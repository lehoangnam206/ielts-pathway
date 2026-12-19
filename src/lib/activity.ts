import { prisma } from "./prisma";
import { dayKey, dayKeyOffset } from "./dates";

interface ActivityInput {
  minutes?: number;
  cardsReviewed?: number;
}

/**
 * Records study activity for today and advances the streak:
 *  - first activity today after studying yesterday → streak + 1
 *  - first activity today after a gap               → streak resets to 1
 *  - further activity today                         → streak unchanged
 */
export async function recordActivity(userId: string, input: ActivityInput = {}) {
  const now = new Date();
  const today = dayKey(now);
  const minutes = Math.max(0, Math.round(input.minutes ?? 0));
  const cards = Math.max(0, Math.round(input.cardsReviewed ?? 0));

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { streakCount: true, lastStudyDate: true },
  });
  if (!user) return null;

  const lastKey = user.lastStudyDate ? dayKey(user.lastStudyDate) : null;
  let streak = user.streakCount;
  if (lastKey !== today) {
    streak = lastKey === dayKeyOffset(-1, now) ? streak + 1 : 1;
  }

  const [, activity] = await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { streakCount: streak, lastStudyDate: now },
    }),
    prisma.dailyActivity.upsert({
      where: { userId_date: { userId, date: today } },
      create: { userId, date: today, minutesStudied: minutes, cardsReviewed: cards },
      update: {
        minutesStudied: { increment: minutes },
        cardsReviewed: { increment: cards },
      },
    }),
  ]);

  return { streak, minutesToday: activity.minutesStudied, cardsToday: activity.cardsReviewed };
}
