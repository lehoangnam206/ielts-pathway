import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/user";
import { parseTranscript } from "@/lib/json";
import { allQuestions, loadGradedAttempt, loadTest, toClientQuestion } from "@/lib/queries";
import { ListeningRoom } from "@/components/test/listening-room";

export const dynamic = "force-dynamic";

export default async function ListeningPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { attempt?: string };
}) {
  const test = await loadTest(params.id, "LISTENING");
  const section = test?.sections[0];
  if (!test || !section) notFound();

  const user = await getCurrentUser();
  const attempt = searchParams.attempt ? await loadGradedAttempt(searchParams.attempt, user.id, test) : null;

  return (
    <ListeningRoom
      test={{ id: test.id, slug: test.slug, title: test.title, durationSeconds: test.durationSeconds }}
      section={{
        title: section.title,
        instructions: section.instructions,
        audioUrl: section.audioUrl,
        // The transcript is needed in the browser to drive the synthesized narration; it is only displayed in review mode.
        transcript: parseTranscript(section.transcript),
      }}
      questions={allQuestions(test).map(toClientQuestion)}
      initialAttempt={attempt}
    />
  );
}
