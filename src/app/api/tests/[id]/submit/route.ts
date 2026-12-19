import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized } from "@/lib/user";
import { recordActivity } from "@/lib/activity";
import { refreshCurrentBand } from "@/lib/progress";
import { allQuestions, gradeAnswers, loadTest, toReviewQuestion } from "@/lib/queries";
import { rawToBand } from "@/lib/scoring";
import { jsonError, readJson } from "@/lib/api";
import type { GradedAttempt } from "@/lib/types";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  answers: z.record(z.string(), z.string().max(200)),
  timeSpentSeconds: z.number().int().min(0).max(6 * 60 * 60),
});

/** Grades a Reading or Listening attempt on the server and stores it. */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;

  try {
    const test = await loadTest(params.id);
    if (!test) return jsonError("Test not found.", 404);
    if (test.skill !== "READING" && test.skill !== "LISTENING" && test.skill !== "THPT") {
      return jsonError("Only Reading, Listening and THPT tests are auto-graded here.", 400);
    }

    const user = await getApiUser();
    if (!user) return unauthorized();
    const questions = allQuestions(test);
    const validIds = new Set(questions.map((q) => q.id));
    const answers = Object.fromEntries(Object.entries(data.answers).filter(([id]) => validIds.has(id)));

    const { score, results } = gradeAnswers(questions, answers);
    // THPT: score out of 10 (0.25 per question on the 40-question paper), stored in bandScore.
    const bandScore =
      test.skill === "THPT"
        ? Math.round((score / Math.max(1, questions.length)) * 40) / 4
        : rawToBand(test.skill as "READING" | "LISTENING", score, questions.length);

    const attempt = await prisma.userAttempt.create({
      data: {
        userId: user.id,
        testId: test.id,
        skill: test.skill,
        score,
        maxScore: questions.length,
        bandScore,
        timeSpentSeconds: data.timeSpentSeconds,
        userAnswers: JSON.stringify(answers),
      },
    });

    await recordActivity(user.id);
    if (test.skill !== "THPT") await refreshCurrentBand(user.id);

    const payload: GradedAttempt = {
      attemptId: attempt.id,
      score,
      maxScore: questions.length,
      bandScore,
      timeSpentSeconds: attempt.timeSpentSeconds,
      completedAt: attempt.completedAt.toISOString(),
      results,
      questions: questions.map(toReviewQuestion),
    };
    return NextResponse.json(payload);
  } catch (err) {
    console.error("[tests/submit]", err);
    return jsonError("Could not grade your answers. Please try again.", 500);
  }
}
