"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Keyboard, Loader2, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { INITIAL_SRS_STATE, previewIntervals } from "@/lib/srs";
import type { Rating } from "@/lib/types";
import { cn } from "@/lib/utils";
import { isDue, shuffle, type StudyCard } from "@/lib/vocab";
import { Flashcard } from "./flashcard";

const NEW_CARDS_PER_SESSION = 10;
const AGAIN_REINSERT_GAP = 3;

const RATINGS: { rating: Rating; label: string; key: string; className: string }[] = [
  { rating: "again", label: "Again", key: "1", className: "border-red-200 bg-danger-soft text-red-700 hover:bg-red-100" },
  { rating: "hard", label: "Hard", key: "2", className: "border-amber-200 bg-warning-soft text-amber-700 hover:bg-amber-100" },
  { rating: "good", label: "Good", key: "3", className: "border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100" },
  { rating: "easy", label: "Easy", key: "4", className: "border-emerald-200 bg-success-soft text-emerald-700 hover:bg-emerald-100" },
];

type ProgressInfo = NonNullable<StudyCard["progress"]>;

interface Props {
  cards: StudyCard[];
  onCardUpdated: (id: string, progress: ProgressInfo) => void;
}

function buildQueue(cards: StudyCard[], studyAhead: boolean): string[] {
  const now = Date.now();
  if (studyAhead) return shuffle(cards).map((c) => c.id);
  const due = cards
    .filter((c) => isDue(c, now))
    .sort((a, b) => new Date(a.progress!.nextReviewDate).getTime() - new Date(b.progress!.nextReviewDate).getTime());
  const fresh = cards.filter((c) => c.progress === null).slice(0, NEW_CARDS_PER_SESSION);
  return [...due, ...fresh].map((c) => c.id);
}

export function SrsSession({ cards, onCardUpdated }: Props) {
  const [queue, setQueue] = useState<string[]>(() => buildQueue(cards, false));
  const [initialSize, setInitialSize] = useState(queue.length);
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<Record<Rating, number>>({ again: 0, hard: 0, good: 0, easy: 0 });
  const [completed, setCompleted] = useState(0);
  const { speak, supported } = useSpeechSynthesis();

  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);
  const current = queue.length > 0 ? cardById.get(queue[0]) ?? null : null;

  const previews = useMemo(() => {
    if (!current) return null;
    const p = current.progress;
    return previewIntervals(
      p ? { easeFactor: p.easeFactor, interval: p.interval, repetitions: p.repetitions, lapses: p.lapses } : INITIAL_SRS_STATE,
    );
  }, [current]);

  const restart = (studyAhead: boolean) => {
    const q = buildQueue(cards, studyAhead);
    setQueue(q);
    setInitialSize(q.length);
    setCompleted(0);
    setStats({ again: 0, hard: 0, good: 0, easy: 0 });
    setFlipped(false);
    setError(null);
  };

  const rate = useCallback(
    async (rating: Rating) => {
      if (!current || saving) return;
      setSaving(true);
      setError(null);
      try {
        const res = await fetch("/api/vocab/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ flashcardId: current.id, rating }),
        });
        const data = (await res.json()) as { progress?: ProgressInfo & { flashcardId: string }; error?: string };
        if (!res.ok || !data.progress) throw new Error(data.error ?? "Could not save the review.");
        const { flashcardId: _ignored, ...progress } = data.progress;
        onCardUpdated(current.id, progress);
        setStats((s) => ({ ...s, [rating]: s[rating] + 1 }));
        setQueue((q) => {
          const [head, ...rest] = q;
          if (rating === "again") {
            const pos = Math.min(AGAIN_REINSERT_GAP, rest.length);
            return [...rest.slice(0, pos), head, ...rest.slice(pos)];
          }
          return rest;
        });
        if (rating !== "again") setCompleted((c) => c + 1);
        setFlipped(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not save the review.");
      } finally {
        setSaving(false);
      }
    },
    [current, saving, onCardUpdated],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (!current) return;
      if (e.code === "Space") {
        // Focused buttons (and the card itself) handle Space natively.
        if (target && (target.tagName === "BUTTON" || target.getAttribute("role") === "button")) return;
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key.toLowerCase() === "s") {
        speak(current.word);
      } else if (flipped) {
        const r = RATINGS.find((x) => x.key === e.key);
        if (r) {
          e.preventDefault();
          void rate(r.rating);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, flipped, rate, speak]);

  if (!current) {
    const reviewed = Object.values(stats).reduce((a, b) => a + b, 0);
    return (
      <Card className="p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-success" />
        <h2 className="mt-3 text-xl font-bold">{reviewed > 0 ? "Session complete! 🎉" : "All caught up!"}</h2>
        <p className="mt-1 text-sm text-muted">
          {reviewed > 0
            ? `Bạn đã ôn ${completed} thẻ (${reviewed} lượt đánh giá). Hẹn gặp lại ở lần ôn tiếp theo!`
            : "Không có thẻ nào đến hạn. Bạn có thể học trước để củng cố thêm."}
        </p>
        {reviewed > 0 && (
          <div className="mx-auto mt-5 grid max-w-md grid-cols-4 gap-2 text-sm">
            {RATINGS.map((r) => (
              <div key={r.rating} className={cn("rounded-md border p-2", r.className)}>
                <p className="text-lg font-bold">{stats[r.rating]}</p>
                <p className="text-xs">{r.label}</p>
              </div>
            ))}
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => restart(false)}>
            <RotateCcw /> Check for due cards
          </Button>
          <Button onClick={() => restart(true)}>
            <Sparkles /> Study ahead (all cards)
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Progress value={(completed / Math.max(1, initialSize)) * 100} />
        <span className="shrink-0 text-xs font-medium text-muted">
          {queue.length} left
        </span>
      </div>

      <Flashcard
        card={current}
        flipped={flipped}
        onFlip={() => setFlipped((f) => !f)}
        onSpeak={(t) => speak(t)}
        speechSupported={supported}
      />

      {error && <p className="text-center text-sm text-danger">{error}</p>}

      {flipped ? (
        <div className="grid grid-cols-4 gap-2">
          {RATINGS.map((r) => (
            <button
              key={r.rating}
              type="button"
              onClick={() => void rate(r.rating)}
              disabled={saving}
              className={cn(
                "flex flex-col items-center rounded-lg border px-2 py-2.5 text-sm font-semibold transition-colors disabled:opacity-60",
                r.className,
              )}
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : r.label}
              <span className="mt-0.5 text-xs font-medium opacity-80">{previews?.[r.rating]}</span>
            </button>
          ))}
        </div>
      ) : (
        <Button className="w-full" size="lg" onClick={() => setFlipped(true)}>
          Show answer
        </Button>
      )}

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted">
        <Keyboard className="h-3.5 w-3.5" /> Space: flip · 1–4: Again/Hard/Good/Easy · S: pronounce
      </p>
    </div>
  );
}
