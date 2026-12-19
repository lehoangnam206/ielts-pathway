import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { loadTest } from "@/lib/queries";
import { toEvaluationView } from "@/lib/json";
import { getAiConfig } from "@/lib/ai/client";
import { SpeakingSimulator, type SpeakingPartView } from "@/components/test/speaking-simulator";

export const dynamic = "force-dynamic";
export const metadata = { title: "AI Speaking Simulator" };

export default async function SpeakingPage({ searchParams }: { searchParams: { attempt?: string; test?: string } }) {
  const user = await getCurrentUser();

  // Reviewing an attempt opens the test it belongs to; otherwise ?test=<slug> or the first speaking test.
  const attemptRow = searchParams.attempt
    ? await prisma.userAttempt.findFirst({
        where: { id: searchParams.attempt, userId: user.id, skill: "SPEAKING" },
        include: { evaluations: { orderBy: { createdAt: "desc" }, take: 1 } },
      })
    : null;

  const fallback = await prisma.mockTest.findFirst({ where: { skill: "SPEAKING" }, orderBy: { createdAt: "asc" }, select: { id: true } });
  const testKey = attemptRow?.testId ?? searchParams.test ?? fallback?.id;
  const test = testKey ? await loadTest(testKey, "SPEAKING") : null;

  if (!test) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-lg font-semibold">No Speaking test found.</p>
        <p className="text-sm text-muted">Run <code className="rounded bg-slate-100 px-1">npx prisma db seed</code> to load the sample test.</p>
        <Link href="/" className="text-sm font-semibold text-brand hover:underline">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const parts: SpeakingPartView[] = test.sections.map((s) => ({
    id: s.id,
    taskType: s.taskType === "PART2" ? "PART2" : s.taskType === "PART3" ? "PART3" : "PART1",
    title: s.title,
    instructions: s.instructions,
    promptText: s.promptText ?? "",
    questions: s.questions.map((q) => ({ id: q.id, text: q.questionText, tipVi: q.explanationVi })),
  }));

  const evaluation = attemptRow?.evaluations[0] ? toEvaluationView(attemptRow.evaluations[0]) : null;

  return (
    <SpeakingSimulator
      test={{ id: test.id, title: test.title }}
      parts={parts}
      initialEvaluation={evaluation}
      aiEnabled={getAiConfig().enabled}
    />
  );
}
