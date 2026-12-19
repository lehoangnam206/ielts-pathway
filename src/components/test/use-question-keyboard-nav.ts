"use client";

import { useEffect } from "react";
import type { ClientQuestion } from "@/lib/types";

/** Alt + ← / → moves between questions (works even while typing in an answer box). */
export function useQuestionKeyboardNav(questions: ClientQuestion[], currentId: string | null, select: (id: string) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      e.preventDefault();
      const index = Math.max(0, questions.findIndex((q) => q.id === currentId));
      const nextIndex = e.key === "ArrowRight" ? Math.min(questions.length - 1, index + 1) : Math.max(0, index - 1);
      const next = questions[nextIndex];
      if (next) {
        select(next.id);
        window.setTimeout(() => {
          const el = document.getElementById(`question-${next.id}`);
          const focusable = el?.querySelector<HTMLElement>("input, select, button[role='radio']");
          focusable?.focus({ preventScroll: true });
        }, 60);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [questions, currentId, select]);
}
