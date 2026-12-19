import type { SpeakingAnswerRecord, SpeakingMetrics } from "../types";
import { countWords } from "../utils";
import { AiGradingError, generateStructured, getAiConfig } from "./client";
import { demoGradeSpeaking } from "./demo-grader";
import { SPEAKING_EXAMINER_PROMPT } from "./prompts";
import { normaliseGradedResult } from "./normalise";
import { speakingJsonSchema, speakingResultZ, type SpeakingResult } from "./schemas";
import { countFillers } from "./text-analysis";

export interface SpeakingGradeOutput {
  result: SpeakingResult;
  metrics: SpeakingMetrics;
  isDemo: boolean;
  model: string;
  notice: string | null;
}

export function computeSpeakingMetrics(answers: SpeakingAnswerRecord[]): SpeakingMetrics {
  const allText = answers.map((a) => a.transcript).join(" ");
  const totalWords = countWords(allText);
  const speakingSeconds = Math.round(answers.reduce((sum, a) => sum + Math.max(0, a.durationSeconds), 0));
  const fillers = countFillers(allText);
  const avgFor = (part: SpeakingAnswerRecord["part"]) => {
    const list = answers.filter((a) => a.part === part);
    if (list.length === 0) return 0;
    return Math.round(list.reduce((sum, a) => sum + countWords(a.transcript), 0) / list.length);
  };
  return {
    totalWords,
    speakingSeconds,
    wordsPerMinute: speakingSeconds > 0 ? Math.round((totalWords / speakingSeconds) * 60) : 0,
    fillerCount: fillers.total,
    fillerBreakdown: fillers.breakdown,
    averageAnswerWords: { PART1: avgFor("PART1"), PART2: avgFor("PART2"), PART3: avgFor("PART3") },
  };
}

const SPEAKING_CRITERIA = [
  ["FC", "Fluency & Coherence"],
  ["LR", "Lexical Resource"],
  ["GRA", "Grammatical Range & Accuracy"],
] as const;

export async function gradeSpeaking(
  answers: SpeakingAnswerRecord[],
  sampleAnswer: string | null,
  targetBand?: number | null,
): Promise<SpeakingGradeOutput> {
  const metrics = computeSpeakingMetrics(answers);
  const config = getAiConfig();

  const demo = (notice: string | null): SpeakingGradeOutput => ({
    result: demoGradeSpeaking({ answers, metrics, sampleAnswer }),
    metrics,
    isDemo: true,
    model: "demo-heuristic-grader",
    notice,
  });

  if (!config.enabled) return demo(null);

  const partLabel = { PART1: "Part 1", PART2: "Part 2 (long turn)", PART3: "Part 3" } as const;
  const transcriptBlock = answers
    .map(
      (a, i) =>
        `[${partLabel[a.part]} · Q${i + 1}] ${a.question}\nDuration: ${Math.round(a.durationSeconds)}s · Words: ${countWords(a.transcript)}\nCandidate: ${a.transcript.trim() || "(no answer)"}`,
    )
    .join("\n\n");

  const userMessage = [
    targetBand ? `STUDENT TARGET BAND: ${targetBand.toFixed(1)}\n` : "",
    "OBJECTIVE METRICS MEASURED BY THE APP:",
    `- Total words: ${metrics.totalWords}`,
    `- Total speaking time: ${metrics.speakingSeconds}s`,
    `- Speech rate: ${metrics.wordsPerMinute} words per minute`,
    `- Filler words: ${metrics.fillerCount} ${JSON.stringify(metrics.fillerBreakdown)}`,
    `- Average answer length: Part 1 ${metrics.averageAnswerWords.PART1} words, Part 2 ${metrics.averageAnswerWords.PART2} words, Part 3 ${metrics.averageAnswerWords.PART3} words`,
    "",
    "TRANSCRIPTS (speech recognition output):",
    transcriptBlock,
  ].join("\n");

  try {
    const { data, model } = await generateStructured({
      system: SPEAKING_EXAMINER_PROMPT,
      user: userMessage,
      schemaName: "ielts_speaking_evaluation",
      jsonSchema: speakingJsonSchema,
      validator: speakingResultZ,
      maxTokens: 4000,
    });
    const transcripts = answers.map((a) => a.transcript).join("\n");
    return { result: normaliseGradedResult(data, SPEAKING_CRITERIA, transcripts), metrics, isDemo: false, model, notice: null };
  } catch (error) {
    const message = error instanceof AiGradingError ? error.message : "AI grading failed.";
    console.error("[grade-speaking] falling back to demo grader:", error);
    return demo(`AI grading was unavailable (${message}). Showing a Demo Mode estimate instead.`);
  }
}
