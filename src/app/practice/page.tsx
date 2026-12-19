import Link from "next/link";
import { BookOpenText, Clock, Headphones, Mic, PenLine } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { SKILLS, type Skill } from "@/lib/types";
import { formatBand, practicePath, reviewPath, skillLabel } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";
export const metadata = { title: "Practice library" };

const META: Record<Skill, { icon: typeof BookOpenText; vi: string; accent: string }> = {
  READING: { icon: BookOpenText, vi: "Đọc hiểu", accent: "bg-sky-50 text-sky-700" },
  LISTENING: { icon: Headphones, vi: "Nghe", accent: "bg-violet-50 text-violet-700" },
  WRITING: { icon: PenLine, vi: "Viết · chấm AI", accent: "bg-rose-50 text-rose-700" },
  SPEAKING: { icon: Mic, vi: "Nói · chấm AI", accent: "bg-emerald-50 text-emerald-700" },
};

export default async function PracticePage() {
  const user = await getCurrentUser();
  const tests = await prisma.mockTest.findMany({
    orderBy: [{ skill: "asc" }, { createdAt: "asc" }],
    include: {
      sections: { select: { _count: { select: { questions: true } } } },
      attempts: {
        where: { userId: user.id },
        orderBy: { completedAt: "desc" },
        select: { id: true, bandScore: true },
      },
    },
  });

  return (
    <div className="container space-y-8 py-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Practice Library</h1>
        <p className="text-sm text-muted">Computer-delivered IELTS practice · Luyện đề theo định dạng thi trên máy tính</p>
      </div>

      {SKILLS.map((skill) => {
        const list = tests.filter((t) => t.skill === skill);
        const { icon: Icon, vi, accent } = META[skill];
        return (
          <section key={skill} className="space-y-3">
            <div className="flex items-center gap-2">
              <span className={`flex h-8 w-8 items-center justify-center rounded-md ${accent}`}>
                <Icon className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-semibold">{skillLabel(skill)}</h2>
              <span className="text-sm text-muted">· {vi}</span>
            </div>
            {list.length === 0 ? (
              <p className="rounded-md border border-dashed border-border p-6 text-sm text-muted">No tests yet.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {list.map((t) => {
                  const questions = t.sections.reduce((s, sec) => s + sec._count.questions, 0);
                  const best = t.attempts.reduce((m, a) => Math.max(m, a.bandScore), 0);
                  const last = t.attempts[0];
                  return (
                    <Card key={t.id} className="flex flex-col p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-semibold leading-snug">{t.title}</h3>
                        <Badge variant="secondary">Band {t.difficulty.toFixed(1)}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted">{t.description}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" /> {Math.round(t.durationSeconds / 60)} min
                        </span>
                        <span>{questions} {skill === "WRITING" ? "task" : "questions"}</span>
                        {t.isFullTest && <Badge variant="default">Full test</Badge>}
                        {best > 0 && <Badge variant="success">Best {formatBand(best)}</Badge>}
                      </div>
                      <div className="mt-4 flex gap-2">
                        <Button asChild size="sm">
                          <Link href={practicePath(skill, t.slug)}>{t.attempts.length ? "Try again" : "Start"}</Link>
                        </Button>
                        {last && (
                          <Button asChild size="sm" variant="outline">
                            <Link href={reviewPath(skill, t.slug, last.id)}>Review last attempt</Link>
                          </Button>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
