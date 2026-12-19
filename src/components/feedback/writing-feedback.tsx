"use client";

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, countWords } from "@/lib/utils";
import type { EvaluationView, InlineCorrection } from "@/lib/types";
import { BandHero, CorrectionsList, CriteriaGrid, ModelAnswer, UpgradesTable } from "./feedback-parts";

interface Segment {
  text: string;
  correctionIndex: number | null;
}

/** Splits the essay into plain and corrected segments (first occurrence of each correction, no overlaps). */
function annotate(text: string, corrections: InlineCorrection[]): Segment[] {
  const ranges: { start: number; end: number; index: number }[] = [];
  corrections.forEach((c, index) => {
    if (!c.original) return;
    let from = 0;
    while (from < text.length) {
      const start = text.indexOf(c.original, from);
      if (start === -1) break;
      const end = start + c.original.length;
      if (!ranges.some((r) => start < r.end && end > r.start)) {
        ranges.push({ start, end, index });
        break;
      }
      from = start + 1;
    }
  });
  ranges.sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start > cursor) segments.push({ text: text.slice(cursor, r.start), correctionIndex: null });
    segments.push({ text: text.slice(r.start, r.end), correctionIndex: r.index });
    cursor = r.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), correctionIndex: null });
  return segments;
}

export function WritingFeedback({ evaluation, notice }: { evaluation: EvaluationView; notice?: string | null }) {
  const [active, setActive] = useState<number | null>(null);
  const segments = useMemo(() => annotate(evaluation.submission, evaluation.inlineCorrections), [evaluation]);

  const select = (index: number, scrollTarget: "essay" | "list") => {
    setActive(index);
    const id = scrollTarget === "essay" ? `essay-mark-${index}` : `correction-${index}`;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <div className="space-y-5">
      <BandHero evaluation={evaluation} title="Writing evaluation · Kết quả chấm bài" notice={notice} />
      <CriteriaGrid criteria={evaluation.criteria} />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              Your essay · Bài của bạn <span className="font-normal text-muted">({countWords(evaluation.submission)} words)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap text-[15px] leading-[1.9] text-ink">
              {segments.map((s, i) =>
                s.correctionIndex === null ? (
                  <span key={i}>{s.text}</span>
                ) : (
                  <button
                    key={i}
                    type="button"
                    id={`essay-mark-${s.correctionIndex}`}
                    onClick={() => select(s.correctionIndex!, "list")}
                    title={`→ ${evaluation.inlineCorrections[s.correctionIndex].corrected}`}
                    className={cn(
                      "inline rounded-sm border-b-2 border-red-400 bg-danger-soft px-0.5 text-left text-red-800 transition-colors",
                      active === s.correctionIndex && "bg-red-200 ring-2 ring-red-300",
                    )}
                  >
                    {s.text}
                  </button>
                ),
              )}
            </div>
            {evaluation.inlineCorrections.length > 0 && (
              <p className="mt-3 text-xs text-muted">Click a red phrase to see its correction · Nhấn vào cụm màu đỏ để xem cách sửa.</p>
            )}
          </CardContent>
        </Card>
        <CorrectionsList corrections={evaluation.inlineCorrections} activeIndex={active} onSelect={(i) => select(i, "essay")} />
      </div>

      <UpgradesTable upgrades={evaluation.upgrades} title="Vocabulary upgrades · Nâng cấp từ vựng" thirdColumn="In context" />
      <ModelAnswer title="Band 8+ model rewrite · Bài viết mẫu (giữ nguyên ý của bạn)" text={evaluation.band8Rewrite} />
    </div>
  );
}
