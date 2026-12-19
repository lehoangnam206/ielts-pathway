import type { Question } from "@prisma/client";
import { prisma } from "./prisma";
import { parseAnswers, parseOptions } from "./json";
import { isAnswerCorrect } from "./scoring";
import type { ClientQuestion, GradedAttempt, QuestionResult, QuestionType, ReviewQuestion, Skill } from "./types";

export async function loadTest(idOrSlug: string, skill?: Skill | "THPT") {
  return prisma.mockTest.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      ...(skill ? { skill } : {}),
    },
    include: {
      sections: {
        orderBy: { order: "asc" },
        include: { questions: { orderBy: { order: "asc" } } },
      },
    },
  });
}

export type LoadedTest = NonNullable<Awaited<ReturnType<typeof loadTest>>>;

export function allQuestions(test: LoadedTest): Question[] {
  return test.sections.flatMap((s) => s.questions);
}

export function toClientQuestion(q: Question): ClientQuestion {
  return {
    id: q.id,
    order: q.order,
    type: q.type as QuestionType,
    questionText: q.questionText,
    options: parseOptions(q.options),
  };
}

export function toReviewQuestion(q: Question): ReviewQuestion {
  return {
    ...toClientQuestion(q),
    correctAnswer: q.correctAnswer,
    evidenceQuote: q.evidenceQuote,
    explanationVi: q.explanationVi,
    explanationEn: q.explanationEn,
  };
}

export function gradeAnswers(questions: Question[], answers: Record<string, string>): { score: number; results: QuestionResult[] } {
  const results = questions.map((q) => {
    const userAnswer = (answers[q.id] ?? "").trim();
    return { questionId: q.id, userAnswer, correct: isAnswerCorrect(q.type, userAnswer, q.correctAnswer) };
  });
  return { score: results.filter((r) => r.correct).length, results };
}

/** Loads a completed Reading/Listening attempt for review mode, re-grading from stored answers. */
export async function loadGradedAttempt(attemptId: string, userId: string, test: LoadedTest): Promise<GradedAttempt | null> {
  const attempt = await prisma.userAttempt.findFirst({ where: { id: attemptId, userId, testId: test.id } });
  if (!attempt) return null;
  const questions = allQuestions(test);
  const answers = parseAnswers(attempt.userAnswers);
  const { results } = gradeAnswers(questions, answers);
  return {
    attemptId: attempt.id,
    score: attempt.score,
    maxScore: attempt.maxScore,
    bandScore: attempt.bandScore,
    timeSpentSeconds: attempt.timeSpentSeconds,
    completedAt: attempt.completedAt.toISOString(),
    results,
    questions: questions.map(toReviewQuestion),
  };
}

/** Passages for the reading room (Reading and THPT tests). */
export function toRoomSections(test: LoadedTest) {
  return test.sections.map((s) => ({
    id: s.id,
    title: s.title,
    instructions: s.instructions,
    passage: s.passageContent ?? "",
    questionIds: s.questions.map((q) => q.id),
  }));
}
