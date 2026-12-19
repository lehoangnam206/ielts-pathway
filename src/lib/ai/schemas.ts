import { z } from "zod";

const band = z.number().min(0).max(9);

const criterionZ = z.object({
  key: z.string(),
  name: z.string(),
  band,
  feedbackEn: z.string(),
  feedbackVi: z.string(),
});

/** Spellings providers use for each criterion (key or name), reduced to capital letters only. */
const CRITERION_ALIASES: Record<string, string> = {
  TR: "TR", TA: "TR", TASKRESPONSE: "TR", TASKACHIEVEMENT: "TR",
  CC: "CC", COHERENCECOHESION: "CC", COHERENCEANDCOHESION: "CC",
  LR: "LR", LEXICALRESOURCE: "LR",
  GRA: "GRA", GR: "GRA", GRAMMATICALRANGEACCURACY: "GRA", GRAMMATICALRANGEANDACCURACY: "GRA",
  FC: "FC", FLUENCYCOHERENCE: "FC", FLUENCYANDCOHERENCE: "FC",
};

/** Maps a criterion returned by the AI to its canonical key (e.g. Task 1 "TA" → "TR"), or null. */
export function canonicalCriterionKey(criterion: { key: string; name: string }): string | null {
  const squash = (value: string) => value.toUpperCase().replace(/[^A-Z]/g, "");
  return CRITERION_ALIASES[squash(criterion.key)] ?? CRITERION_ALIASES[squash(criterion.name)] ?? null;
}

/** Without json_schema enforcement a provider may omit a criterion; that response is then
 * rejected (and retried) instead of inventing a score for the missing criterion. */
const criteriaCovering = (keys: string[]) =>
  z
    .array(criterionZ)
    .refine((criteria) => keys.every((k) => criteria.some((c) => canonicalCriterionKey(c) === k)), {
      message: `criteria must include ${keys.join(", ")}`,
    });

const correctionZ = z.object({
  original: z.string(),
  corrected: z.string(),
  errorType: z.string(),
  explanationVi: z.string(),
});

export const writingResultZ = z.object({
  overallBand: band,
  summaryEn: z.string(),
  summaryVi: z.string(),
  criteria: criteriaCovering(["TR", "CC", "LR", "GRA"]),
  inlineCorrections: z.array(correctionZ),
  vocabularyUpgrades: z.array(
    z.object({ basicWord: z.string(), band8Alternative: z.string(), contextExample: z.string() }),
  ),
  band8Rewrite: z.string(),
});
export type WritingResult = z.infer<typeof writingResultZ>;

export const speakingResultZ = z.object({
  overallBand: band,
  summaryEn: z.string(),
  summaryVi: z.string(),
  criteria: criteriaCovering(["FC", "LR", "GRA"]),
  inlineCorrections: z.array(correctionZ),
  phrasingUpgrades: z.array(
    z.object({ original: z.string(), nativeAlternative: z.string(), explanationVi: z.string() }),
  ),
  tipsVi: z.array(z.string()),
  band8SampleAnswer: z.string(),
});
export type SpeakingResult = z.infer<typeof speakingResultZ>;

// ── JSON Schemas for OpenAI Structured Outputs (strict mode: every property required,
//    additionalProperties false). Kept hand-written so no extra dependency is needed.

const str = (description: string) => ({ type: "string", description });
const num = (description: string) => ({ type: "number", description });

const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});

const criterionJson = (keys: string[]) =>
  obj({
    key: { type: "string", enum: keys },
    name: str("Criterion name in English"),
    band: num("Band score for this criterion, 0–9 in steps of 0.5"),
    feedbackEn: str("2–4 sentences of specific feedback in English quoting the student's text"),
    feedbackVi: str("The same feedback written naturally in Vietnamese"),
  });

const correctionJson = obj({
  original: str("Exact substring copied character-for-character from the student's text"),
  corrected: str("Corrected version of that substring"),
  errorType: str("Short label, e.g. Subject–verb agreement, Article, Word form, Collocation, Tense"),
  explanationVi: str("Clear explanation of the rule in Vietnamese"),
});

export const writingJsonSchema = obj({
  overallBand: num("Overall band = mean of the 4 criteria rounded to the nearest 0.5"),
  summaryEn: str("2–3 sentence overall verdict with the single most important next step, in English"),
  summaryVi: str("The same verdict in Vietnamese"),
  criteria: { type: "array", items: criterionJson(["TR", "CC", "LR", "GRA"]) },
  inlineCorrections: { type: "array", items: correctionJson },
  vocabularyUpgrades: {
    type: "array",
    items: obj({
      basicWord: str("Basic word or phrase the student actually used"),
      band8Alternative: str("More precise, natural Band 8 alternative"),
      contextExample: str("Example sentence using the alternative in the context of this essay"),
    }),
  },
  band8Rewrite: str("Full Band 8+ rewrite that keeps the student's position and main ideas; paragraphs separated by blank lines"),
});

export const speakingJsonSchema = obj({
  overallBand: num("Overall band = mean of the 3 criteria rounded to the nearest 0.5"),
  summaryEn: str("2–3 sentence overall verdict in English"),
  summaryVi: str("The same verdict in Vietnamese"),
  criteria: { type: "array", items: criterionJson(["FC", "LR", "GRA"]) },
  inlineCorrections: { type: "array", items: correctionJson },
  phrasingUpgrades: {
    type: "array",
    items: obj({
      original: str("Phrase the student actually said"),
      nativeAlternative: str("More natural, idiomatic spoken alternative a native speaker would use"),
      explanationVi: str("Why it sounds better, in Vietnamese"),
    }),
  },
  tipsVi: { type: "array", items: str("One concrete, actionable tip in Vietnamese") },
  band8SampleAnswer: str("A Band 8 spoken-style model answer for the Part 2 cue card that reuses the student's own ideas"),
});
