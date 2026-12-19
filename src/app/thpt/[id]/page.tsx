import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/user";
import { allQuestions, loadGradedAttempt, loadTest, toClientQuestion, toRoomSections } from "@/lib/queries";
import { ReadingRoom } from "@/components/test/reading-room";

export const dynamic = "force-dynamic";

export default async function ThptTestPage({ params, searchParams }: { params: { id: string }; searchParams: { attempt?: string } }) {
  const test = await loadTest(params.id, "THPT");
  if (!test || test.sections.length === 0) notFound();

  const user = await getCurrentUser();
  const attempt = searchParams.attempt ? await loadGradedAttempt(searchParams.attempt, user.id, test) : null;

  return (
    <ReadingRoom
      exam="THPT"
      test={{ id: test.id, slug: test.slug, title: test.title, durationSeconds: test.durationSeconds }}
      sections={toRoomSections(test)}
      questions={allQuestions(test).map(toClientQuestion)}
      initialAttempt={attempt}
    />
  );
}
