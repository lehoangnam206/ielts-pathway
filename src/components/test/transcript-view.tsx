"use client";

import { useEffect, useRef } from "react";
import { cn, escapeRegExp, formatClock } from "@/lib/utils";
import type { TranscriptLine } from "@/lib/types";

interface Props {
  lines: TranscriptLine[];
  currentTime: number;
  playing: boolean;
  onSeek: (time: number) => void;
  /** All evidence quotes (highlighted lightly) and the active one (highlighted strongly). */
  keywords: string[];
  activeKeyword: string | null;
}

function renderWithKeywords(text: string, keywords: string[], active: string | null) {
  const list = keywords.filter((k) => k && text.includes(k));
  if (list.length === 0) return text;
  const re = new RegExp(`(${list.map(escapeRegExp).join("|")})`, "g");
  return text.split(re).map((part, i) =>
    list.includes(part) ? (
      <mark key={i} className={cn("rounded px-0.5", part === active ? "hl-evidence text-ink" : "bg-amber-100 text-ink")}>
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

/** Synchronised transcript: the line being played is highlighted; clicking a line seeks to it. */
export function TranscriptView({ lines, currentTime, playing, onSeek, keywords, activeKeyword }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const speakers = Array.from(new Set(lines.map((l) => l.speaker)));
  const activeIndex = lines.findIndex((l, i) => currentTime >= l.start && currentTime < (lines[i + 1]?.start ?? Infinity));

  useEffect(() => {
    if (!playing || activeIndex < 0) return;
    containerRef.current
      ?.querySelector<HTMLElement>(`[data-line="${activeIndex}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeIndex, playing]);

  useEffect(() => {
    if (!activeKeyword) return;
    const idx = lines.findIndex((l) => l.text.includes(activeKeyword));
    if (idx >= 0) containerRef.current?.querySelector<HTMLElement>(`[data-line="${idx}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activeKeyword, lines]);

  return (
    <div ref={containerRef} className="space-y-1">
      {lines.map((line, i) => (
        <button
          key={`${line.start}-${i}`}
          type="button"
          data-line={i}
          onClick={() => onSeek(line.start)}
          className={cn(
            "flex w-full gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors",
            i === activeIndex ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-slate-50",
          )}
        >
          <span className="w-10 shrink-0 pt-0.5 font-mono text-[11px] text-muted">{formatClock(line.start)}</span>
          <span className="min-w-0 flex-1">
            <span className={cn("mr-1.5 text-xs font-semibold uppercase tracking-wide", speakers.indexOf(line.speaker) % 2 === 0 ? "text-brand-700" : "text-emerald-700")}>
              {line.speaker}:
            </span>
            <span className="leading-relaxed text-ink">{renderWithKeywords(line.text, keywords, activeKeyword)}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
