import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/user";
import { allQuestions, loadGradedAttempt, loadTest, toClientQuestion, toRoomSections } from "@/lib/queries";
import { ReadingRoom } from "@/components/test/reading-room";

export const dynamic = "force-dynamic";

export default async function ReadingPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { attempt?: string };
}) {
  const test = await loadTest(params.id, "READING");
  const section = test?.sections[0];
  if (!test || !section) notFound();

  const user = await getCurrentUser();
  const attempt = searchParams.attempt ? await loadGradedAttempt(searchParams.attempt, user.id, test) : null;

  return (
    <ReadingRoom
      test={{ id: test.id, slug: test.slug, title: test.title, durationSeconds: test.durationSeconds }}
      sections={toRoomSections(test)}
      questions={allQuestions(test).map(toClientQuestion)}
      initialAttempt={attempt}
    />
  );
}
