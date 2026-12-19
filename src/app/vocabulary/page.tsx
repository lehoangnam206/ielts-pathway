import Link from "next/link";
import { Brain, Repeat } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/user";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DeckGrid, type DeckSummary } from "@/components/vocabulary/deck-grid";

export const dynamic = "force-dynamic";
export const metadata = { title: "Vocabulary" };

export default async function VocabularyPage() {
  const user = await getCurrentUser();
  const now = new Date();
  const decks = await prisma.vocabDeck.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      cards: {
        select: {
          id: true,
          progress: { where: { userId: user.id }, select: { status: true, nextReviewDate: true } },
        },
      },
    },
  });

  const summaries: DeckSummary[] = decks.map((deck) => {
    let due = 0;
    let mastered = 0;
    let learning = 0;
    let fresh = 0;
    for (const card of deck.cards) {
      const p = card.progress[0];
      if (!p) fresh++;
      else {
        if (p.status === "MASTERED") mastered++;
        else learning++;
        if (p.nextReviewDate <= now) due++;
      }
    }
    return {
      slug: deck.slug,
      title: deck.title,
      titleVi: deck.titleVi,
      description: deck.description,
      category: deck.category,
      color: deck.color,
      total: deck.cards.length,
      due,
      mastered,
      learning,
      fresh,
    };
  });

  const totalDue = summaries.reduce((s, d) => s + d.due, 0);
  const totalMastered = summaries.reduce((s, d) => s + d.mastered, 0);
  const totalCards = summaries.reduce((s, d) => s + d.total, 0);

  return (
    <div className="container space-y-6 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Smart Vocabulary Hub</h1>
          <p className="text-sm text-muted">Từ vựng IELTS theo chủ đề · ôn tập thông minh với thuật toán SM-2</p>
        </div>
        <Button asChild disabled={totalCards === 0}>
          <Link href="/vocabulary/all">
            <Repeat /> {totalDue > 0 ? `Review ${totalDue} due cards` : "Study all decks"}
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Due now</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{totalDue}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Mastered</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {totalMastered}
            <span className="text-sm font-medium text-muted"> / {totalCards}</span>
          </p>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <Brain className="h-8 w-8 shrink-0 text-brand" />
          <p className="text-xs text-muted">
            Words reviewed at growing intervals (1 day → 6 days → weeks) move into long-term memory. A word counts as
            <span className="font-semibold text-ink"> mastered</span> once its interval reaches 21 days.
          </p>
        </Card>
      </div>

      <DeckGrid decks={summaries} />
    </div>
  );
}
