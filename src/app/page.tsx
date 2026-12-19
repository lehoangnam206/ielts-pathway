import Link from "next/link";
import { School, ArrowRight, BookOpenText, Clock, Flame, Headphones, Mic, PenLine, Target, Trophy } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { effectiveStreak, getCurrentUser } from "@/lib/user";
import { getSkillBands } from "@/lib/progress";
import { dayKey, lastNDayKeys, startOfToday, weekdayLabel } from "@/lib/dates";
import { cn, formatBand, formatDateVi, formatDurationShort, formatScore10, practicePath, reviewPath, skillLabel } from "@/lib/utils";
import { SKILLS } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { BandRing } from "@/components/dashboard/band-ring";
import { SkillRadar } from "@/components/dashboard/skill-radar";
import { WeeklyChart } from "@/components/dashboard/weekly-chart";
import { StudyPlan, type PlanItem } from "@/components/dashboard/study-plan";
import { GoalSettings } from "@/components/dashboard/goal-settings";

export const dynamic = "force-dynamic";

const SKILL_ICON = { LISTENING: Headphones, READING: BookOpenText, WRITING: PenLine, SPEAKING: Mic, THPT: School } as const;

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const now = new Date();
  const today = dayKey(now);
  const weekKeys = lastNDayKeys(7, now);

  const [activities, dueCount, totalCards, progressCount, masteredCount, skillBands, recent, todaysAttempts, tests] =
    await Promise.all([
      prisma.dailyActivity.findMany({ where: { userId: user.id, date: { in: weekKeys } } }),
      prisma.userCardProgress.count({ where: { userId: user.id, nextReviewDate: { lte: now } } }),
      prisma.flashcard.count(),
      prisma.userCardProgress.count({ where: { userId: user.id } }),
      prisma.userCardProgress.count({ where: { userId: user.id, status: "MASTERED" } }),
      getSkillBands(user.id),
      prisma.userAttempt.findMany({
        where: { userId: user.id },
        orderBy: { completedAt: "desc" },
        take: 8,
        include: { test: { select: { slug: true, title: true } } },
      }),
      prisma.userAttempt.findMany({
        where: { userId: user.id, completedAt: { gte: startOfToday(now) } },
        select: { skill: true },
      }),
      prisma.mockTest.findMany({ select: { slug: true, skill: true, sections: { select: { taskType: true } } } }),
    ]);

  const todayActivity = activities.find((a) => a.date === today);
  const minutesToday = todayActivity?.minutesStudied ?? 0;
  const cardsToday = todayActivity?.cardsReviewed ?? 0;
  const newCards = Math.max(0, totalCards - progressCount);
  const doneSkills = new Set(todaysAttempts.map((a) => a.skill));
  const streak = effectiveStreak(user);

  const firstOf = (skill: string, taskType?: string) =>
    tests.find((t) => t.skill === skill && (!taskType || t.sections.some((s) => s.taskType === taskType)))?.slug ?? "";

  const planItems: PlanItem[] = [
    {
      id: "flashcards",
      label: dueCount > 0 ? `Review ${Math.min(dueCount, 15)} due flashcards` : "Learn 10 new words",
      hint: dueCount > 0 ? `Ôn ${dueCount} thẻ đến hạn theo lịch SRS` : `${newCards} thẻ mới đang chờ bạn`,
      href: "/vocabulary/all",
      autoDone: dueCount === 0 && cardsToday >= 10,
    },
    {
      id: "reading",
      label: "Complete 1 Reading passage",
      hint: "20 phút · T/F/NG, MCQ, điền từ",
      href: practicePath("READING", firstOf("READING")),
      autoDone: doneSkills.has("READING"),
    },
    {
      id: "listening",
      label: "Practise 1 Listening section",
      hint: "Nghe và điền form · có transcript khi xem lại",
      href: practicePath("LISTENING", firstOf("LISTENING")),
      autoDone: doneSkills.has("LISTENING"),
    },
    {
      id: "writing",
      label: "Write 1 Task 2 essay",
      hint: "40 phút · chấm điểm AI theo 4 tiêu chí",
      href: practicePath("WRITING", firstOf("WRITING", "TASK2")),
      autoDone: doneSkills.has("WRITING"),
    },
    {
      id: "speaking",
      label: "Run a Speaking simulation",
      hint: "Part 1–3 · ghi âm và nhận phản hồi",
      href: "/practice/speaking",
      autoDone: doneSkills.has("SPEAKING"),
    },
  ];

  const radarData = SKILLS.map((s) => ({ skill: skillLabel(s), band: skillBands[s] ?? 0, target: user.targetBand }));
  const weekly = weekKeys.map((key) => ({
    label: weekdayLabel(key),
    minutes: activities.find((a) => a.date === key)?.minutesStudied ?? 0,
    isToday: key === today,
  }));
  const goalPct = (minutesToday / Math.max(1, user.dailyGoalMins)) * 100;
  const gap = user.targetBand - user.currentBand;

  return (
    <div className="container space-y-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">Xin chào,</p>
          <h1 className="text-2xl font-bold tracking-tight">{user.name} 👋</h1>
        </div>
        <GoalSettings name={user.name} targetBand={user.targetBand} dailyGoalMins={user.dailyGoalMins} />
      </div>

      {/* Hero overview */}
      <Card className="overflow-hidden">
        <div className="grid gap-6 p-5 md:grid-cols-[auto_1fr] md:p-6">
          <div className="flex justify-center">
            <BandRing current={user.currentBand} target={user.targetBand} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-border p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-muted">
                <Target className="h-4 w-4 text-brand" /> Band gap
              </div>
              <p className="mt-2 text-2xl font-bold">
                {user.currentBand > 0 ? (gap > 0 ? `+${gap.toFixed(1)}` : "Reached 🎉") : "–"}
              </p>
              <p className="mt-1 text-xs text-muted">
                {user.currentBand > 0 ? `to reach Band ${formatBand(user.targetBand)}` : "Complete a test to get your estimate"}
              </p>
            </div>
            <div className="rounded-lg border border-border p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-muted">
                <Flame className="h-4 w-4 text-orange-500" /> Study streak
              </div>
              <p className="mt-2 text-2xl font-bold">
                {streak} <span className="text-base font-medium text-muted">day{streak === 1 ? "" : "s"}</span>
              </p>
              <div className="mt-2 flex gap-1">
                {weekly.map((d) => (
                  <span
                    key={d.label + d.isToday}
                    title={`${d.label}: ${d.minutes} min`}
                    className={cn("h-1.5 flex-1 rounded-full", d.minutes > 0 ? "bg-orange-400" : "bg-slate-200")}
                  />
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-border p-4">
              <div className="flex items-center gap-2 text-sm font-medium text-muted">
                <Clock className="h-4 w-4 text-success" /> Today
              </div>
              <p className="mt-2 text-2xl font-bold">
                {minutesToday}
                <span className="text-base font-medium text-muted"> / {user.dailyGoalMins} min</span>
              </p>
              <Progress
                value={goalPct}
                className="mt-2"
                indicatorClassName={goalPct >= 100 ? "bg-success" : "bg-brand"}
              />
            </div>
            <div className="sm:col-span-3">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Last 7 days</p>
              <WeeklyChart data={weekly} goal={user.dailyGoalMins} />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Skill readiness */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>4-Skill Readiness</CardTitle>
            <CardDescription>Average of your 3 most recent attempts per skill</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <SkillRadar data={radarData} />
            <div className="space-y-3">
              {SKILLS.map((skill) => {
                const band = skillBands[skill];
                const Icon = SKILL_ICON[skill];
                const ok = band !== null && band >= user.targetBand;
                return (
                  <div key={skill} className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0 text-muted" />
                    <span className="w-20 text-sm font-medium">{skillLabel(skill)}</span>
                    <Progress
                      value={((band ?? 0) / 9) * 100}
                      indicatorClassName={band === null ? "bg-slate-300" : ok ? "bg-success" : band >= user.targetBand - 1 ? "bg-warning" : "bg-danger"}
                    />
                    <span className="w-10 text-right text-sm font-semibold">{formatBand(band)}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Study plan */}
        <Card className="lg:col-span-3">
          <CardHeader className="flex-row items-start justify-between gap-2">
            <div>
              <CardTitle>Today&apos;s Study Plan</CardTitle>
              <CardDescription>Kế hoạch học hôm nay — tự động đánh dấu khi bạn hoàn thành</CardDescription>
            </div>
            <Badge variant={dueCount > 0 ? "warning" : "success"}>
              {dueCount} due · {masteredCount} mastered
            </Badge>
          </CardHeader>
          <CardContent>
            <StudyPlan items={planItems} dayKey={today} />
          </CardContent>
        </Card>
      </div>

      {/* Recent tests */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Test History</CardTitle>
            <CardDescription>Lịch sử làm bài gần đây</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/practice">
              Practice library <ArrowRight />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted">
              <Trophy className="mx-auto mb-2 h-6 w-6 text-slate-300" />
              No attempts yet — start with a Reading passage to get your first band estimate.
            </div>
          ) : (
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-2 font-medium">Test</th>
                    <th className="px-3 py-2 font-medium">Skill</th>
                    <th className="px-3 py-2 font-medium">Score</th>
                    <th className="px-3 py-2 font-medium">Band</th>
                    <th className="px-3 py-2 font-medium">Time</th>
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-5 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {recent.map((a) => {
                    const Icon = SKILL_ICON[a.skill as keyof typeof SKILL_ICON] ?? BookOpenText;
                    return (
                      <tr key={a.id} className="border-b border-border last:border-0 hover:bg-slate-50">
                        <td className="max-w-[260px] truncate px-5 py-3 font-medium">{a.test.title}</td>
                        <td className="px-3 py-3">
                          <span className="inline-flex items-center gap-1.5 text-muted">
                            <Icon className="h-3.5 w-3.5" /> {skillLabel(a.skill)}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-muted">{a.maxScore > 0 ? `${a.score}/${a.maxScore}` : "AI graded"}</td>
                        <td className="px-3 py-3">
                          {a.skill === "THPT" ? (
                            <Badge variant={a.bandScore >= 8 ? "success" : a.bandScore >= 6.5 ? "warning" : "danger"}>
                              {formatScore10(a.bandScore)}/10
                            </Badge>
                          ) : (
                            <Badge variant={a.bandScore >= user.targetBand ? "success" : a.bandScore >= user.targetBand - 1 ? "warning" : "danger"}>
                              {formatBand(a.bandScore)}
                            </Badge>
                          )}
                        </td>
                        <td className="px-3 py-3 text-muted">{formatDurationShort(a.timeSpentSeconds)}</td>
                        <td className="px-3 py-3 text-muted">{formatDateVi(a.completedAt)}</td>
                        <td className="px-5 py-3 text-right">
                          <Link href={reviewPath(a.skill, a.test.slug, a.id)} className="text-xs font-semibold text-brand hover:underline">
                            {a.maxScore > 0 ? "Review mistakes" : "View feedback"} →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
