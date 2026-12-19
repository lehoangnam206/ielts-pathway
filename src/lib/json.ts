import { z } from "zod";
import type {
  CriteriaScore,
  EvaluationView,
  InlineCorrection,
  QuestionOption,
  SpeakingExtra,
  TranscriptLine,
  VocabUpgrade,
} from "./types";

/**
 * Parse a JSON string column with a zod schema. Never throws: malformed or legacy data
 * returns the fallback so a single bad row cannot crash a page.
 */
export function parseJson<T>(raw: string | null | undefined, schema: z.ZodType<T>, fallback: T): T {
  if (!raw) return fallback;
  try {
    const result = schema.safeParse(JSON.parse(raw));
    return result.success ? result.data : fallback;
  } catch {
    return fallback;
  }
}

export const optionSchema = z.object({ key: z.string(), text: z.string() });
export const optionsSchema = z.array(optionSchema);

export const transcriptSchema = z.array(
  z.object({ start: z.number(), end: z.number(), speaker: z.string(), text: z.string() }),
);

export const stringArraySchema = z.array(z.string());
export const answersSchema = z.record(z.string(), z.string());

export const criteriaSchema = z.array(
  z.object({
    key: z.string(),
    name: z.string(),
    band: z.number(),
    feedbackEn: z.string(),
    feedbackVi: z.string(),
  }),
);

export const correctionsSchema = z.array(
  z.object({
    original: z.string(),
    corrected: z.string(),
    errorType: z.string(),
    explanationVi: z.string(),
  }),
);

export const upgradesSchema = z.array(
  z.object({
    basicWord: z.string(),
    band8Alternative: z.string(),
    contextExample: z.string(),
  }),
);

const partEnum = z.enum(["PART1", "PART2", "PART3"]);

export const speakingExtraSchema = z.object({
  metrics: z.object({
    totalWords: z.number(),
    speakingSeconds: z.number(),
    wordsPerMinute: z.number(),
    fillerCount: z.number(),
    fillerBreakdown: z.record(z.string(), z.number()),
    averageAnswerWords: z.object({ PART1: z.number(), PART2: z.number(), PART3: z.number() }),
  }),
  tipsVi: z.array(z.string()),
  answers: z.array(
    z.object({
      questionId: z.string(),
      part: partEnum,
      question: z.string(),
      transcript: z.string(),
      durationSeconds: z.number(),
      audioUrl: z.string().nullable(),
    }),
  ),
  notes: z.string().optional(),
  pronunciation: z
    .object({
      band: z.number(),
      clips: z.array(
        z.object({
          questionId: z.string(),
          part: partEnum,
          seconds: z.number(),
          band: z.number(),
          heardTranscript: z.string(),
          issues: z.array(z.object({ word: z.string(), heardAs: z.string(), issueType: z.string(), tipVi: z.string() })),
          strengthsEn: z.string(),
          summaryEn: z.string(),
          summaryVi: z.string(),
          model: z.string(),
        }),
      ),
    })
    .nullable()
    .optional(),
});

export const parseOptions = (raw: string | null | undefined): QuestionOption[] =>
  parseJson(raw, optionsSchema, []);

export const parseTranscript = (raw: string | null | undefined): TranscriptLine[] =>
  parseJson(raw, transcriptSchema, []);

export const parseStringArray = (raw: string | null | undefined): string[] =>
  parseJson(raw, stringArraySchema, []);

export const parseAnswers = (raw: string | null | undefined): Record<string, string> =>
  parseJson(raw, answersSchema, {});

export const parseCriteria = (raw: string | null | undefined): CriteriaScore[] =>
  parseJson(raw, criteriaSchema, []);

export const parseCorrections = (raw: string | null | undefined): InlineCorrection[] =>
  parseJson(raw, correctionsSchema, []);

export const parseUpgrades = (raw: string | null | undefined): VocabUpgrade[] =>
  parseJson(raw, upgradesSchema, []);

export const parseSpeakingExtra = (raw: string | null | undefined): SpeakingExtra | null =>
  parseJson<SpeakingExtra | null>(raw, speakingExtraSchema, null);

interface EvaluationRow {
  id: string;
  attemptId: string;
  skill: string;
  overallBand: number;
  criteriaScores: string;
  inlineCorrections: string;
  upgradedVocab: string;
  band8SampleRewrite: string;
  summaryEn: string;
  summaryVi: string;
  userSubmissionText: string;
  audioBlobUrl: string | null;
  extraFeedback: string;
  isDemo: boolean;
  model: string;
  createdAt: Date;
}

export function toEvaluationView(row: EvaluationRow): EvaluationView {
  const skill = row.skill === "SPEAKING" ? "SPEAKING" : "WRITING";
  return {
    id: row.id,
    attemptId: row.attemptId,
    skill,
    overallBand: row.overallBand,
    criteria: parseCriteria(row.criteriaScores),
    inlineCorrections: parseCorrections(row.inlineCorrections),
    upgrades: parseUpgrades(row.upgradedVocab),
    band8Rewrite: row.band8SampleRewrite,
    summaryEn: row.summaryEn,
    summaryVi: row.summaryVi,
    submission: row.userSubmissionText,
    audioUrl: row.audioBlobUrl,
    isDemo: row.isDemo,
    model: row.model,
    createdAt: row.createdAt.toISOString(),
    speaking: skill === "SPEAKING" ? parseSpeakingExtra(row.extraFeedback) : null,
  };
}
