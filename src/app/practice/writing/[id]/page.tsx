import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { loadTest } from "@/lib/queries";
import { toEvaluationView } from "@/lib/json";
import { getAiConfig } from "@/lib/ai/client";
import { WritingLab } from "@/components/test/writing-lab";

export const dynamic = "force-dynamic";

export default async function WritingPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { attempt?: string };
}) {
  const test = await loadTest(params.id, "WRITING");
  const section = test?.sections[0];
  if (!test || !section) notFound();

  const user = await getCurrentUser();
  const evaluationRow = searchParams.attempt
    ? await prisma.aiEvaluation.findFirst({
        where: { attemptId: searchParams.attempt, skill: "WRITING", attempt: { userId: user.id, testId: test.id } },
        orderBy: { createdAt: "desc" },
      })
    : null;

  const taskType = section.taskType === "TASK1" ? "TASK1" : "TASK2";

  return (
    <WritingLab
      test={{ id: test.id, slug: test.slug, title: test.title, durationSeconds: test.durationSeconds }}
      section={{
        title: section.title,
        instructions: section.instructions,
        promptText: section.promptText ?? "",
        chartImageUrl: section.chartImageUrl,
        taskType,
        minWords: section.minWords ?? (taskType === "TASK1" ? 150 : 250),
      }}
      initialEvaluation={evaluationRow ? toEvaluationView(evaluationRow) : null}
      aiEnabled={getAiConfig().enabled}
    />
  );
}
