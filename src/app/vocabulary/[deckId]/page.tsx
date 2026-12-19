import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { parseStringArray } from "@/lib/json";
import type { CardStatus } from "@/lib/types";
import type { StudyCard } from "@/lib/vocab";
import { VocabStudyRoom } from "@/components/vocabulary/study-room";

export const dynamic = "force-dynamic";

/** /vocabulary/all studies every deck together; otherwise the param is a deck slug or id. */
export default async function DeckPage({ params }: { params: { deckId: string } }) {
  const user = await getCurrentUser();
  const isAll = params.deckId === "all";

  const deck = isAll
    ? null
    : await prisma.vocabDeck.findFirst({ where: { OR: [{ slug: params.deckId }, { id: params.deckId }] } });
  if (!isAll && !deck) notFound();

  const flashcards = await prisma.flashcard.findMany({
    where: deck ? { deckId: deck.id } : {},
    orderBy: [{ deckId: "asc" }, { word: "asc" }],
    include: {
      deck: { select: { title: true } },
      progress: { where: { userId: user.id } },
    },
  });

  const cards: StudyCard[] = flashcards.map((c) => {
    const p = c.progress[0];
    return {
      id: c.id,
      word: c.word,
      ipa: c.ipa,
      partOfSpeech: c.partOfSpeech,
      definitionEn: c.definitionEn,
      meaningVi: c.meaningVi,
      exampleSentence: c.exampleSentence,
      collocations: parseStringArray(c.collocations),
      bandLevel: c.bandLevel,
      deckTitle: c.deck.title,
      progress: p
        ? {
            easeFactor: p.easeFactor,
            interval: p.interval,
            repetitions: p.repetitions,
            lapses: p.lapses,
            status: p.status as CardStatus,
            nextReviewDate: p.nextReviewDate.toISOString(),
          }
        : null,
    };
  });

  return (
    <div className="container max-w-4xl space-y-5 py-6">
      <div>
        <Link href="/vocabulary" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ChevronLeft className="h-4 w-4" /> All decks
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{deck ? deck.title : "All decks · Daily review"}</h1>
        <p className="text-sm text-muted">{deck ? deck.titleVi : "Ôn tập tất cả thẻ đến hạn từ mọi bộ từ"}</p>
      </div>
      {cards.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted">This deck has no cards yet.</p>
      ) : (
        <VocabStudyRoom cards={cards} />
      )}
    </div>
  );
}
