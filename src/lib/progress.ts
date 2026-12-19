import { prisma } from "./prisma";
import { overallFromCriteria, roundToHalf } from "./scoring";
import { SKILLS, type Skill } from "./types";

export type SkillBands = Record<Skill, number | null>;

/**
 * Estimated band per skill = average of the three most recent attempts in that skill,
 * rounded to the nearest half band. Skills without attempts return null.
 */
export async function getSkillBands(userId: string): Promise<SkillBands> {
  const entries = await Promise.all(
    SKILLS.map(async (skill) => {
      const recent = await prisma.userAttempt.findMany({
        where: { userId, skill, bandScore: { gt: 0 } },
        orderBy: { completedAt: "desc" },
        take: 3,
        select: { bandScore: true },
      });
      if (recent.length === 0) return [skill, null] as const;
      const mean = recent.reduce((sum, a) => sum + a.bandScore, 0) / recent.length;
      return [skill, roundToHalf(mean)] as const;
    }),
  );
  return Object.fromEntries(entries) as SkillBands;
}

/** Recomputes and stores the overall estimated band (IELTS rounding over available skills). */
export async function refreshCurrentBand(userId: string): Promise<number> {
  const bands = await getSkillBands(userId);
  const available = Object.values(bands).filter((b): b is number => b !== null);
  const overall = overallFromCriteria(available);
  await prisma.user.update({ where: { id: userId }, data: { currentBand: overall } });
  return overall;
}
