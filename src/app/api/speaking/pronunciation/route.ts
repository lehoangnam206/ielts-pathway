import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getApiUser, unauthorized } from "@/lib/user";
import { getAiConfig, AiGradingError } from "@/lib/ai/client";
import { assessPronunciation } from "@/lib/ai/grade-pronunciation";
import { loadTest } from "@/lib/queries";
import { clientIp, rateLimit } from "@/lib/auth/rate-limit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

/** Stays under the 4.5 MB request limit of serverless hosts: 2 min of 16 kHz mono WAV ≈ 3.8 MB. */
const MAX_BYTES = 4_300_000;

/** Reads the duration from a PCM WAV header (data bytes / byte rate). */
function wavSeconds(buf: Buffer): number | null {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") return null;
  const byteRate = buf.readUInt32LE(28);
  return byteRate > 0 ? (buf.length - 44) / byteRate : null;
}

/**
 * Scores the pronunciation of one recorded answer from the audio itself (audio-capable model
 * required, e.g. Gemini). Body: multipart with `audio` (WAV), `testId`, `questionId`.
 */
export async function POST(request: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();
  if (!getAiConfig().enabled) return jsonError("Pronunciation scoring needs an AI API key.", 503);
  if (!rateLimit(`pron:${user.id}:${clientIp()}`, 40, 60 * 60 * 1000)) {
    return jsonError("Too many pronunciation checks this hour. Try again later.", 429);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Expected multipart/form-data.");
  }
  const audio = form.get("audio");
  const testId = String(form.get("testId") ?? "");
  const questionId = String(form.get("questionId") ?? "");
  if (!(audio instanceof Blob) || audio.size === 0) return jsonError("Missing audio.");
  if (audio.size > MAX_BYTES) return jsonError("Recording is too long (max 2 minutes).", 413);

  const wav = Buffer.from(await audio.arrayBuffer());
  const seconds = wavSeconds(wav);
  if (seconds === null) return jsonError("Audio must be a PCM WAV file.", 415);
  if (seconds < 2) return jsonError("Recording is too short to assess.", 422);

  const test = await loadTest(testId, "SPEAKING");
  const section = test?.sections.find((s) => s.questions.some((q) => q.id === questionId));
  const question = section?.questions.find((q) => q.id === questionId);
  if (!section || !question) return jsonError("Question not found.", 404);

  try {
    const clip = await assessPronunciation({
      wav,
      questionId,
      part: (section.taskType ?? "PART1") as "PART1" | "PART2" | "PART3",
      question: question.questionText,
      seconds,
    });
    return NextResponse.json(clip);
  } catch (err) {
    console.error("[speaking/pronunciation]", err);
    const status = err instanceof AiGradingError ? err.status : 502;
    return jsonError(err instanceof Error ? err.message : "Pronunciation scoring failed.", status);
  }
}
