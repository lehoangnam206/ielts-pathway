import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized } from "@/lib/user";
import { recordActivity } from "@/lib/activity";
import { refreshCurrentBand } from "@/lib/progress";
import { loadTest } from "@/lib/queries";
import { gradeWriting } from "@/lib/ai/grade-writing";
import { toEvaluationView } from "@/lib/json";
import { countWords } from "@/lib/utils";
import { jsonError, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const bodySchema = z.object({
  testId: z.string().min(1),
  essay: z.string().max(20_000),
  timeSpentSeconds: z.number().int().min(0).max(4 * 60 * 60),
});

/**
 * Grades an IELTS Writing response with the AI examiner (or the Demo Mode grader when no
 * API key is configured), then stores the attempt and its evaluation.
 */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;

  const words = countWords(data.essay);
  if (words < 30) {
    return jsonError(`Please write at least 30 words before submitting (you have ${words}).`, 422);
  }

  try {
    const test = await loadTest(data.testId, "WRITING");
    const section = test?.sections[0];
    if (!test || !section) return jsonError("Writing task not found.", 404);

    const user = await getApiUser();
    if (!user) return unauthorized();
    const taskType = section.taskType === "TASK1" ? "TASK1" : "TASK2";
    const graded = await gradeWriting({
      essay: data.essay,
      prompt: section.promptText ?? "",
      taskType,
      minWords: section.minWords ?? (taskType === "TASK1" ? 150 : 250),
      chartDescription: section.chartDescription,
      targetBand: user.targetBand,
    });

    const { result } = graded;

    const { attempt, evaluation } = await prisma.$transaction(async (tx) => {
      const attempt = await tx.userAttempt.create({
        data: {
          userId: user.id,
          testId: test.id,
          skill: "WRITING",
          bandScore: result.overallBand,
          timeSpentSeconds: data.timeSpentSeconds,
          userAnswers: JSON.stringify({ [section.id]: data.essay }),
        },
      });
      const evaluation = await tx.aiEvaluation.create({
        data: {
          attemptId: attempt.id,
          skill: "WRITING",
          sectionId: section.id,
          userSubmissionText: data.essay,
          overallBand: result.overallBand,
          criteriaScores: JSON.stringify(result.criteria),
          inlineCorrections: JSON.stringify(result.inlineCorrections),
          upgradedVocab: JSON.stringify(result.vocabularyUpgrades),
          band8SampleRewrite: result.band8Rewrite,
          summaryEn: result.summaryEn,
          summaryVi: result.summaryVi,
          isDemo: graded.isDemo,
          model: graded.model,
        },
      });
      return { attempt, evaluation };
    });

    await recordActivity(user.id); // study minutes are tracked by the page heartbeat
    await refreshCurrentBand(user.id);

    return NextResponse.json({
      attemptId: attempt.id,
      evaluation: toEvaluationView(evaluation),
      notice: graded.notice,
    });
  } catch (err) {
    console.error("[grade-writing]", err);
    return jsonError("Something went wrong while grading your essay. Your text is still saved in the editor — please try again.", 500);
  }
}
