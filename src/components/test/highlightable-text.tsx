"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eraser, Highlighter } from "lucide-react";
import { cn } from "@/lib/utils";

export type HighlightColor = "yellow" | "green";
export interface TextRange {
  start: number;
  end: number;
}
export interface Highlight extends TextRange {
  color: HighlightColor;
}

/** Removes `cut` from every highlight, splitting highlights that straddle it. */
export function subtractRange(list: Highlight[], cut: TextRange): Highlight[] {
  const out: Highlight[] = [];
  for (const h of list) {
    if (h.end <= cut.start || h.start >= cut.end) {
      out.push(h);
      continue;
    }
    if (h.start < cut.start) out.push({ ...h, end: cut.start });
    if (h.end > cut.end) out.push({ ...h, start: cut.end });
  }
  return out;
}

export function addHighlight(list: Highlight[], range: TextRange, color: HighlightColor): Highlight[] {
  return [...subtractRange(list, range), { ...range, color }].sort((a, b) => a.start - b.start);
}

interface Paragraph {
  start: number;
  end: number;
}

function splitParagraphs(text: string): Paragraph[] {
  const result: Paragraph[] = [];
  const re = /\n\s*\n/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) result.push({ start: last, end: m.index });
    last = m.index + m[0].length;
  }
  if (last < text.length) result.push({ start: last, end: text.length });
  return result;
}

interface Props {
  text: string;
  highlights: Highlight[];
  onHighlightsChange?: (next: Highlight[]) => void;
  /** Range rendered with the evidence style and scrolled into view when it changes. */
  evidence?: TextRange | null;
  className?: string;
  paragraphClassName?: string;
}

/**
 * Renders plain text (paragraphs separated by blank lines) with user highlights and an
 * evidence highlight. Selecting text shows a floating toolbar: yellow, green or erase.
 * Offsets are absolute character positions in `text`, so highlights survive re-renders.
 */
export function HighlightableText({ text, highlights, onHighlightsChange, evidence, className, paragraphClassName }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [toolbar, setToolbar] = useState<{ x: number; y: number; range: TextRange } | null>(null);
  const paragraphs = useMemo(() => splitParagraphs(text), [text]);
  const editable = !!onHighlightsChange;

  const pointToOffset = useCallback(
    (node: Node, offset: number): number | null => {
      const root = rootRef.current;
      if (!root || !root.contains(node)) return null;
      const element = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
      const para = element?.closest<HTMLElement>("[data-pstart]");
      if (para && root.contains(para)) {
        const r = document.createRange();
        r.setStart(para, 0);
        r.setEnd(node, offset);
        return Number(para.dataset.pstart) + r.toString().length;
      }
      if (node === root) {
        const child = root.childNodes[offset] as HTMLElement | undefined;
        return child?.dataset?.pstart ? Number(child.dataset.pstart) : text.length;
      }
      return null;
    },
    [text.length],
  );

  const readSelection = useCallback(() => {
    if (!editable) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      setToolbar(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const a = pointToOffset(range.startContainer, range.startOffset);
    const b = pointToOffset(range.endContainer, range.endOffset);
    if (a === null || b === null || a === b) {
      setToolbar(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    setToolbar({
      x: Math.min(window.innerWidth - 90, Math.max(90, rect.left + rect.width / 2)),
      y: Math.max(8, rect.top - 48),
      range: { start: Math.min(a, b), end: Math.max(a, b) },
    });
  }, [editable, pointToOffset]);

  useEffect(() => {
    if (!editable) return;
    let timer: number | undefined;
    const onChange = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(readSelection, 180);
    };
    const hide = () => setToolbar(null);
    document.addEventListener("selectionchange", onChange);
    window.addEventListener("resize", hide);
    const scroller = rootRef.current?.closest(".scroll-pane");
    scroller?.addEventListener("scroll", hide, { passive: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("selectionchange", onChange);
      window.removeEventListener("resize", hide);
      scroller?.removeEventListener("scroll", hide);
    };
  }, [editable, readSelection]);

  useEffect(() => {
    if (!evidence) return;
    const el = rootRef.current?.querySelector<HTMLElement>('[data-evidence="true"]');
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [evidence]);

  const apply = (action: HighlightColor | "erase") => {
    if (!toolbar || !onHighlightsChange) return;
    const next = action === "erase" ? subtractRange(highlights, toolbar.range) : addHighlight(highlights, toolbar.range, action);
    onHighlightsChange(next);
    window.getSelection()?.removeAllRanges();
    setToolbar(null);
  };

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      {paragraphs.map((p) => {
        const cuts = new Set<number>([p.start, p.end]);
        for (const h of highlights) {
          if (h.end > p.start && h.start < p.end) {
            cuts.add(Math.max(p.start, h.start));
            cuts.add(Math.min(p.end, h.end));
          }
        }
        if (evidence && evidence.end > p.start && evidence.start < p.end) {
          cuts.add(Math.max(p.start, evidence.start));
          cuts.add(Math.min(p.end, evidence.end));
        }
        const points = [...cuts].sort((x, y) => x - y);
        return (
          <p key={p.start} data-pstart={p.start} className={paragraphClassName}>
            {points.slice(0, -1).map((segStart, i) => {
              const segEnd = points[i + 1];
              if (segEnd <= segStart) return null;
              const inEvidence = !!evidence && segStart >= evidence.start && segEnd <= evidence.end;
              let color: HighlightColor | null = null;
              for (const h of highlights) if (segStart >= h.start && segEnd <= h.end) color = h.color;
              return (
                <span
                  key={segStart}
                  data-evidence={inEvidence ? "true" : undefined}
                  className={cn(inEvidence ? "hl-evidence" : color === "yellow" ? "hl-yellow" : color === "green" ? "hl-green" : undefined)}
                >
                  {text.slice(segStart, segEnd)}
                </span>
              );
            })}
          </p>
        );
      })}

      {toolbar && (
        <div
          className="fixed z-50 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-border bg-white p-1 shadow-lg"
          style={{ left: toolbar.x, top: toolbar.y }}
          onMouseDown={(e) => e.preventDefault()}
          role="toolbar"
          aria-label="Highlighter"
        >
          <Highlighter className="mx-1 h-4 w-4 text-muted" aria-hidden />
          <button
            type="button"
            onClick={() => apply("yellow")}
            className="h-7 w-7 rounded-md border border-yellow-300 bg-yellow-200 hover:ring-2 hover:ring-yellow-300"
            aria-label="Highlight yellow"
          />
          <button
            type="button"
            onClick={() => apply("green")}
            className="h-7 w-7 rounded-md border border-green-300 bg-green-200 hover:ring-2 hover:ring-green-300"
            aria-label="Highlight green"
          />
          <button
            type="button"
            onClick={() => apply("erase")}
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-slate-100 hover:text-ink"
            aria-label="Clear highlight in selection"
          >
            <Eraser className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
