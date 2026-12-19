import OpenAI from "openai";
import type { z } from "zod";

export interface AiConfig {
  enabled: boolean;
  apiKey: string;
  baseURL: string;
  model: string;
  structuredOutputs: boolean;
}

export function getAiConfig(): AiConfig {
  const apiKey = (process.env.API_KEY ?? process.env.OPENAI_API_KEY ?? "").trim();
  return {
    enabled: apiKey.length > 0,
    apiKey,
    baseURL: (process.env.BASE_URL ?? "https://api.openai.com/v1").trim(),
    model: (process.env.AI_MODEL ?? "gpt-4o-mini").trim(),
    structuredOutputs: (process.env.AI_STRUCTURED_OUTPUTS ?? "true").trim().toLowerCase() !== "false",
  };
}

export function createAiClient(
  config: AiConfig = getAiConfig(),
  options: { timeout?: number; maxRetries?: number } = {},
): OpenAI {
  return new OpenAI({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
    timeout: options.timeout ?? 60_000,
    maxRetries: options.maxRetries ?? 1,
  });
}

/**
 * Total time one grading may spend on AI calls. The grading routes allow 120 s, so this leaves
 * room to fall back to the demo grader and save the attempt instead of hitting a 504.
 */
export const GRADING_BUDGET_MS = 90_000;
/** A json_object retry is only attempted if at least this much of the budget is left. */
const MIN_RETRY_MS = 20_000;

export class AiGradingError extends Error {
  constructor(
    message: string,
    public readonly status = 502,
  ) {
    super(message);
    this.name = "AiGradingError";
  }
}

interface StructuredRequest<T> {
  system: string;
  user: string;
  schemaName: string;
  jsonSchema: Record<string, unknown>;
  validator: z.ZodType<T>;
  temperature?: number;
  maxTokens?: number;
  /** Overrides GRADING_BUDGET_MS (used by tests). */
  budgetMs?: number;
  /** Overrides AI_MODEL for this call. */
  model?: string;
  /** Optional audio attached to the user message (base64 WAV); needs an audio-capable model such as Gemini. */
  audio?: { base64: string; format: "wav" | "mp3" };
}

function extractJson(content: string): unknown {
  const trimmed = content.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) throw new AiGradingError("The AI response did not contain JSON.");
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    // Truncated or malformed JSON: surfaced as AiGradingError so generateStructured retries once.
    throw new AiGradingError("The AI response contained malformed JSON.");
  }
}

/**
 * Calls any OpenAI-compatible chat completions endpoint and returns validated JSON.
 * Tries Structured Outputs (json_schema, strict) first; if the provider rejects that
 * response_format it retries once in JSON mode with the schema embedded in the prompt.
 */
export async function generateStructured<T>(req: StructuredRequest<T>): Promise<{ data: T; model: string }> {
  const config = getAiConfig();
  if (!config.enabled) throw new AiGradingError("No API key configured.", 503);

  // Retries are handled here (one json_object attempt), so the SDK must not add its own.
  const client = createAiClient(config, { maxRetries: 0 });
  const deadline = Date.now() + (req.budgetMs ?? GRADING_BUDGET_MS);

  const run = async (mode: "json_schema" | "json_object") => {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new AiGradingError("The AI provider took too long to respond.", 504);
    const userContent =
      mode === "json_object"
        ? `${req.user}\n\nReturn ONLY a JSON object that matches this JSON Schema exactly:\n${JSON.stringify(req.jsonSchema)}`
        : req.user;

    const completion = await client.chat.completions.create({
      model: req.model || config.model,
      temperature: req.temperature ?? 0.2,
      max_tokens: req.maxTokens ?? 4000,
      messages: [
        { role: "system", content: req.system },
        req.audio
          ? {
              role: "user",
              content: [
                { type: "text", text: userContent },
                { type: "input_audio", input_audio: { data: req.audio.base64, format: req.audio.format } },
              ],
            }
          : { role: "user", content: userContent },
      ],
      response_format:
        mode === "json_schema"
          ? { type: "json_schema", json_schema: { name: req.schemaName, strict: true, schema: req.jsonSchema } }
          : { type: "json_object" },
    }, { timeout: remaining });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new AiGradingError("The AI returned an empty response.");
    const parsed = req.validator.safeParse(extractJson(content));
    if (!parsed.success) {
      throw new AiGradingError(`The AI response did not match the expected format: ${parsed.error.issues[0]?.message ?? "invalid"}`);
    }
    return { data: parsed.data, model: completion.model || req.model || config.model };
  };

  const firstMode = config.structuredOutputs ? "json_schema" : "json_object";
  try {
    return await run(firstMode);
  } catch (error) {
    const status = error instanceof OpenAI.APIError ? error.status : undefined;
    // Overloaded provider (e.g. Gemini "high demand" 503): wait a moment and try the same request once more.
    if ((status === 500 || status === 503) && deadline - Date.now() >= MIN_RETRY_MS) {
      await new Promise((r) => setTimeout(r, 1500));
      try {
        return await run(firstMode);
      } catch (retryError) {
        throw toGradingError(retryError);
      }
    }
    // Providers without json_schema support answer 400; malformed output is also worth one retry.
    const retryable =
      config.structuredOutputs &&
      (status === 400 || status === 422 || error instanceof AiGradingError) &&
      deadline - Date.now() >= MIN_RETRY_MS;
    if (retryable) {
      try {
        return await run("json_object");
      } catch (retryError) {
        throw toGradingError(retryError);
      }
    }
    throw toGradingError(error);
  }
}

export function toGradingError(error: unknown): AiGradingError {
  if (error instanceof AiGradingError) return error;
  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return new AiGradingError("The AI provider took too long to respond.", 504);
  }
  if (error instanceof OpenAI.APIError) {
    if (error.status === 401 || error.status === 403) {
      return new AiGradingError("The AI provider rejected the API key. Check API_KEY and BASE_URL in .env.", 502);
    }
    if (error.status === 429) return new AiGradingError("The AI provider is rate-limiting requests. Try again in a minute.", 429);
    if (error.status === 404) return new AiGradingError("Model not found. Check AI_MODEL in .env.", 502);
    return new AiGradingError(`AI provider error (${error.status ?? "network"}): ${error.message}`, 502);
  }
  if (error instanceof Error) return new AiGradingError(error.message, 502);
  return new AiGradingError("Unknown AI error.", 502);
}
