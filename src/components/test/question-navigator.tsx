"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ClientQuestion, QuestionResult } from "@/lib/types";

interface Props {
  questions: ClientQuestion[];
  answers: Record<string, string>;
  flagged: Set<string>;
  currentId: string | null;
  onSelect: (id: string) => void;
  results?: QuestionResult[] | null;
  rightSlot?: React.ReactNode;
}

/** Bottom question-number navigator (like the CD-IELTS footer). Alt+←/→ moves between questions. */
export function QuestionNavigator({ questions, answers, flagged, currentId, onSelect, results, rightSlot }: Props) {
  const index = Math.max(0, questions.findIndex((q) => q.id === currentId));
  const go = (delta: number) => {
    const next = questions[Math.min(questions.length - 1, Math.max(0, index + delta))];
    if (next) onSelect(next.id);
  };
  const answered = questions.filter((q) => (answers[q.id] ?? "").trim()).length;

  return (
    <nav
      className="pb-safe sticky bottom-0 z-20 flex shrink-0 items-center gap-2 border-t border-border bg-white px-2 py-2 sm:px-4"
      aria-label="Question navigator"
    >
      <button
        type="button"
        onClick={() => go(-1)}
        disabled={index === 0}
        className="rounded-md p-2 text-muted hover:bg-slate-100 disabled:opacity-30"
        aria-label="Previous question (Alt+Left)"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-1">
        {questions.map((q, i) => {
          const result = results?.find((r) => r.questionId === q.id);
          const isAnswered = !!(answers[q.id] ?? "").trim();
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelect(q.id)}
              aria-current={q.id === currentId ? "step" : undefined}
              aria-label={`Question ${i + 1}${isAnswered ? ", answered" : ""}${flagged.has(q.id) ? ", flagged" : ""}`}
              className={cn(
                "relative h-8 min-w-8 shrink-0 rounded-md border px-2 text-sm font-semibold transition-colors",
                result
                  ? result.correct
                    ? "border-emerald-300 bg-success-soft text-emerald-700"
                    : "border-red-300 bg-danger-soft text-red-700"
                  : isAnswered
                    ? "border-brand bg-brand text-white"
                    : "border-border bg-white text-ink hover:bg-slate-50",
                q.id === currentId && "ring-2 ring-brand ring-offset-1",
              )}
            >
              {i + 1}
              {flagged.has(q.id) && !result && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-amber-400" />}
            </button>
          );
        })}
      </div>
      <span className="hidden shrink-0 text-xs text-muted sm:inline">
        {results ? `${results.filter((r) => r.correct).length}/${questions.length} correct` : `${answered}/${questions.length} answered`}
      </span>
      <button
        type="button"
        onClick={() => go(1)}
        disabled={index >= questions.length - 1}
        className="rounded-md p-2 text-muted hover:bg-slate-100 disabled:opacity-30"
        aria-label="Next question (Alt+Right)"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
      {rightSlot}
    </nav>
  );
}
