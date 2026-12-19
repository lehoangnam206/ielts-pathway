"use client";

import { useState } from "react";
import { Brain, ListChecks, Table2 } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useStudyHeartbeat } from "@/hooks/use-study-heartbeat";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import type { StudyCard } from "@/lib/vocab";
import { formatInterval } from "@/lib/srs";
import { SrsSession } from "./srs-session";
import { QuickQuiz } from "./quick-quiz";
import { Volume2 } from "lucide-react";

export function VocabStudyRoom({ cards: initialCards }: { cards: StudyCard[] }) {
  useStudyHeartbeat();
  const [cards, setCards] = useState(initialCards);
  const { speak, supported } = useSpeechSynthesis();

  const updateCard = (id: string, progress: NonNullable<StudyCard["progress"]>) =>
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, progress } : c)));

  return (
    <Tabs defaultValue="study">
      <TabsList className="w-full sm:w-auto">
        <TabsTrigger value="study" className="flex-1 sm:flex-none">
          <Brain /> SRS Study
        </TabsTrigger>
        <TabsTrigger value="quiz" className="flex-1 sm:flex-none">
          <ListChecks /> Quick Quiz
        </TabsTrigger>
        <TabsTrigger value="list" className="flex-1 sm:flex-none">
          <Table2 /> Word list
        </TabsTrigger>
      </TabsList>

      <TabsContent value="study">
        <SrsSession cards={cards} onCardUpdated={updateCard} />
      </TabsContent>

      <TabsContent value="quiz">
        <QuickQuiz cards={cards} />
      </TabsContent>

      <TabsContent value="list">
        <div className="overflow-hidden rounded-lg border border-border bg-white">
          <ul className="divide-y divide-border">
            {cards.map((c) => (
              <li key={c.id} className="flex items-start gap-3 p-4">
                <button
                  type="button"
                  onClick={() => speak(c.word)}
                  disabled={!supported}
                  className="mt-0.5 rounded-md p-1.5 text-muted hover:bg-slate-100 hover:text-brand disabled:opacity-40"
                  aria-label={`Pronounce ${c.word}`}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-semibold">{c.word}</span>
                    <span className="font-mono text-xs text-muted">{c.ipa}</span>
                    <span className="text-xs italic text-muted">{c.partOfSpeech}</span>
                  </div>
                  <p className="text-sm text-ink">{c.meaningVi}</p>
                  <p className="text-xs text-muted">{c.definitionEn}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge variant={c.progress?.status === "MASTERED" ? "success" : c.progress ? "warning" : "secondary"}>
                    {c.progress?.status === "MASTERED" ? "Mastered" : c.progress ? "Learning" : "New"}
                  </Badge>
                  {c.progress && <span className="text-[11px] text-muted">every {formatInterval(c.progress.interval)}</span>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </TabsContent>
    </Tabs>
  );
}
