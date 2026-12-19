"use client";

import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { useExplanationLang } from "@/components/providers/language-provider";

/** Segmented EN | VI switch controlling the language of explanations and feedback. */
export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang } = useExplanationLang();
  return (
    <div
      className={cn("inline-flex items-center gap-1 rounded-md border border-border bg-white p-0.5 text-xs", className)}
      role="group"
      aria-label="Explanation language"
    >
      <Languages className="ml-1.5 h-3.5 w-3.5 text-muted" aria-hidden />
      {(["en", "vi"] as const).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => setLang(value)}
          aria-pressed={lang === value}
          className={cn(
            "rounded px-2 py-1 font-semibold uppercase transition-colors",
            lang === value ? "bg-brand text-white" : "text-muted hover:text-ink",
          )}
        >
          {value}
        </button>
      ))}
    </div>
  );
}
