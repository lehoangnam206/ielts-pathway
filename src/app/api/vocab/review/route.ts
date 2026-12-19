import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized } from "@/lib/user";
import { recordActivity } from "@/lib/activity";
import { INITIAL_SRS_STATE, previewIntervals, schedule } from "@/lib/srs";
import { jsonError, readJson } from "@/lib/api";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  flashcardId: z.string().min(1),
  rating: z.enum(["again", "hard", "good", "easy"]),
});

/** Applies one SM-2 review to a flashcard for the current student. */
export async function POST(request: Request) {
  const { data, error } = await readJson(request, bodySchema);
  if (error) return error;

  try {
    const user = await getApiUser();
    if (!user) return unauthorized();
    const card = await prisma.flashcard.findUnique({ where: { id: data.flashcardId }, select: { id: true } });
    if (!card) return jsonError("Flashcard not found.", 404);

    const existing = await prisma.userCardProgress.findUnique({
      where: { userId_flashcardId: { userId: user.id, flashcardId: card.id } },
    });
    const state = existing
      ? {
          easeFactor: existing.easeFactor,
          interval: existing.interval,
          repetitions: existing.repetitions,
          lapses: existing.lapses,
        }
      : INITIAL_SRS_STATE;

    const now = new Date();
    const next = schedule(state, data.rating, now);

    const progress = await prisma.userCardProgress.upsert({
      where: { userId_flashcardId: { userId: user.id, flashcardId: card.id } },
      create: {
        userId: user.id,
        flashcardId: card.id,
        easeFactor: next.easeFactor,
        interval: next.interval,
        repetitions: next.repetitions,
        lapses: next.lapses,
        status: next.status,
        nextReviewDate: next.nextReviewDate,
        lastReviewedAt: now,
      },
      update: {
        easeFactor: next.easeFactor,
        interval: next.interval,
        repetitions: next.repetitions,
        lapses: next.lapses,
        status: next.status,
        nextReviewDate: next.nextReviewDate,
        lastReviewedAt: now,
      },
    });

    const activity = await recordActivity(user.id, { cardsReviewed: 1 });

    return NextResponse.json({
      progress: {
        flashcardId: progress.flashcardId,
        easeFactor: progress.easeFactor,
        interval: progress.interval,
        repetitions: progress.repetitions,
        lapses: progress.lapses,
        status: progress.status,
        nextReviewDate: progress.nextReviewDate.toISOString(),
      },
      preview: previewIntervals(next, now),
      streak: activity?.streak ?? null,
    });
  } catch (err) {
    console.error("[vocab/review]", err);
    return jsonError("Could not save your review. Please try again.", 500);
  }
}
