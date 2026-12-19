import { countWords } from "../utils";
import { AiGradingError, generateStructured, getAiConfig } from "./client";
import { demoGradeWriting } from "./demo-grader";
import { WRITING_EXAMINER_PROMPT } from "./prompts";
import { normaliseGradedResult } from "./normalise";
import { writingJsonSchema, writingResultZ, type WritingResult } from "./schemas";

export interface WritingGradeInput {
  essay: string;
  prompt: string;
  taskType: "TASK1" | "TASK2";
  minWords: number;
  chartDescription?: string | null;
  /** The student's goal; feedback explains the gap to it (scores are never adjusted to it). */
  targetBand?: number | null;
}

export interface WritingGradeOutput {
  result: WritingResult;
  isDemo: boolean;
  model: string;
  notice: string | null;
}

function writingCriteria(taskType: "TASK1" | "TASK2") {
  return [
    ["TR", taskType === "TASK1" ? "Task Achievement" : "Task Response"],
    ["CC", "Coherence & Cohesion"],
    ["LR", "Lexical Resource"],
    ["GRA", "Grammatical Range & Accuracy"],
  ] as const;
}

export async function gradeWriting(input: WritingGradeInput): Promise<WritingGradeOutput> {
  const config = getAiConfig();
  const demo = (notice: string | null): WritingGradeOutput => ({
    result: demoGradeWriting({ essay: input.essay, taskType: input.taskType, minWords: input.minWords }),
    isDemo: true,
    model: "demo-heuristic-grader",
    notice,
  });

  if (!config.enabled) return demo(null);

  const words = countWords(input.essay);
  const userMessage = [
    `TASK TYPE: IELTS Academic Writing ${input.taskType === "TASK1" ? "Task 1 (report on a visual)" : "Task 2 (essay)"}`,
    `MINIMUM WORDS: ${input.minWords}`,
    input.targetBand ? `STUDENT TARGET BAND: ${input.targetBand.toFixed(1)}` : "",
    "",
    "TASK PROMPT:",
    input.prompt,
    input.chartDescription ? `\nVISUAL DATA (described for you): ${input.chartDescription}` : "",
    "",
    `CANDIDATE RESPONSE (${words} words):`,
    '"""',
    input.essay,
    '"""',
  ].join("\n");

  try {
    const { data, model } = await generateStructured({
      system: WRITING_EXAMINER_PROMPT,
      user: userMessage,
      schemaName: "ielts_writing_evaluation",
      jsonSchema: writingJsonSchema,
      validator: writingResultZ,
      maxTokens: 4500,
    });
    return { result: normaliseGradedResult(data, writingCriteria(input.taskType), input.essay), isDemo: false, model, notice: null };
  } catch (error) {
    const message = error instanceof AiGradingError ? error.message : "AI grading failed.";
    console.error("[grade-writing] falling back to demo grader:", error);
    return demo(`AI grading was unavailable (${message}). Showing a Demo Mode estimate instead.`);
  }
}
