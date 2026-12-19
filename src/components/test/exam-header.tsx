"use client";

import Link from "next/link";
import { Clock, X } from "lucide-react";
import { cn, formatClock } from "@/lib/utils";

interface ExamHeaderProps {
  title: string;
  subtitle?: string;
  /** Seconds remaining; omit to hide the timer. */
  remaining?: number;
  /** When true, leaving asks for confirmation. */
  confirmExit?: boolean;
  exitHref?: string;
  children?: React.ReactNode;
}

export function TimerBadge({ remaining, label = "remaining" }: { remaining: number; label?: string }) {
  const critical = remaining <= 60;
  const warning = remaining <= 5 * 60;
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-sm font-semibold tabular-nums",
        critical
          ? "animate-pulse border-red-200 bg-danger-soft text-red-700"
          : warning
            ? "border-amber-200 bg-warning-soft text-amber-700"
            : "border-border bg-white text-ink",
      )}
      role="timer"
      aria-live={critical ? "assertive" : "off"}
      aria-label={`${formatClock(remaining)} ${label}`}
    >
      <Clock className="h-4 w-4" />
      {formatClock(remaining)}
    </div>
  );
}

/** Minimal exam-mode header (inspired by the computer-delivered IELTS interface). */
export function ExamHeader({ title, subtitle, remaining, confirmExit = false, exitHref = "/practice", children }: ExamHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-white px-3 sm:px-4">
      <Link
        href={exitHref}
        onClick={(e) => {
          if (confirmExit && !window.confirm("Leave this test? Your current answers will not be saved.")) e.preventDefault();
        }}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-slate-100 hover:text-ink"
        aria-label="Exit test"
        title="Exit"
      >
        <X className="h-5 w-5" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold leading-tight">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
      </div>
      {remaining !== undefined && <TimerBadge remaining={remaining} />}
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </header>
  );
}
