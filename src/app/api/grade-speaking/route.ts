import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized } from "@/lib/user";
import { recordActivity } from "@/lib/activity";
import { refreshCurrentBand } from "@/lib/progress";
import { loadTest } from "@/lib/queries";
import { gradeSpeaking } from "@/lib/ai/grade-speaking";
import { buildPronunciationReport, pronunciationClipZ, withPronunciation } from "@/lib/ai/grade-pronunciation";
import { toEvaluationView } from "@/lib/json";
import { countWords } from "@/lib/utils";
import { jsonError, readJson } from "@/lib/api";
import type { SpeakingAnswerRecord, SpeakingExtra } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const bodySchema = z.object({
  testId: z.string().min(1),
  notes: z.string().max(2000).optional(),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        transcript: z.string().max(10_000),
        durationSeconds: z.number().min(0).max(600),
        audioUrl: z.string().max(300).nullable(),
      }),
    )
    .min(1)
    .max(30),
  /** Results of /api/speaking/pronunciation for the recorded answers (optional). */
  pronunciation: z.array(pronunciationClipZ).max(8).optional(),
});

/** Grades a full Speaking test from transcripts and stores the attempt + evaluation. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;

  const totalWords = data.answers.reduce((sum, a) => sum + countWords(a.transcript), 0);
  if (totalWords < 15) {
    return jsonError(
      "We could not find enough speech to grade (fewer than 15 words). Check your microphone, or type your answers in the transcript boxes.",
      422,
    );
  }

  try {
    const test = await loadTest(data.testId, "SPEAKING");
    if (!test) return jsonError("Speaking test not found.", 404);

    const questionMeta = new Map<string, { part: SpeakingAnswerRecord["part"]; text: string; sample: string }>();
    for (const section of test.sections) {
      const part = (section.taskType ?? "PART1") as SpeakingAnswerRecord["part"];
      for (const q of section.questions) questionMeta.set(q.id, { part, text: q.questionText, sample: q.explanationEn });
    }

    const records: SpeakingAnswerRecord[] = data.answers
      .filter((a) => questionMeta.has(a.questionId))
      .map((a) => {
        const meta = questionMeta.get(a.questionId)!;
        return {
          questionId: a.questionId,
          part: meta.part,
          question: meta.text,
          transcript: a.transcript.trim(),
          durationSeconds: a.durationSeconds,
          audioUrl: a.audioUrl,
        };
      });
    if (records.length === 0) return jsonError("None of the answers match this test's questions.", 422);

    const part2 = records.find((r) => r.part === "PART2");
    const sampleAnswer = part2 ? questionMeta.get(part2.questionId)?.sample || null : null;

    const user = await getApiUser();
    if (!user) return unauthorized();
    const graded = await gradeSpeaking(records, sampleAnswer, user.targetBand);
    const { metrics } = graded;
    const pronunciation = buildPronunciationReport((data.pronunciation ?? []).filter((c) => questionMeta.has(c.questionId)));
    const result = withPronunciation(graded.result, pronunciation);

    const extra: SpeakingExtra = { metrics, tipsVi: result.tipsVi, answers: records, notes: data.notes, pronunciation };
    const submission = records
      .map((r) => `[${r.part}] ${r.question}\n${r.transcript || "(no answer)"}`)
      .join("\n\n");

    const { attempt, evaluation } = await prisma.$transaction(async (tx) => {
      const attempt = await tx.userAttempt.create({
        data: {
          userId: user.id,
          testId: test.id,
          skill: "SPEAKING",
          bandScore: result.overallBand,
          timeSpentSeconds: Math.round(metrics.speakingSeconds),
          userAnswers: JSON.stringify(Object.fromEntries(records.map((r) => [r.questionId, r.transcript]))),
        },
      });
      const evaluation = await tx.aiEvaluation.create({
        data: {
          attemptId: attempt.id,
          skill: "SPEAKING",
          userSubmissionText: submission,
          audioBlobUrl: part2?.audioUrl ?? records.find((r) => r.audioUrl)?.audioUrl ?? null,
          overallBand: result.overallBand,
          criteriaScores: JSON.stringify(result.criteria),
          inlineCorrections: JSON.stringify(result.inlineCorrections),
          upgradedVocab: JSON.stringify(
            result.phrasingUpgrades.map((p) => ({
              basicWord: p.original,
              band8Alternative: p.nativeAlternative,
              contextExample: p.explanationVi,
            })),
          ),
          band8SampleRewrite: result.band8SampleAnswer,
          summaryEn: result.summaryEn,
          summaryVi: result.summaryVi,
          extraFeedback: JSON.stringify(extra),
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
    console.error("[grade-speaking]", err);
    return jsonError("Something went wrong while grading your speaking test. Please try again.", 500);
  }
}
