"use client";

import { RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LangToggle } from "@/components/lang-toggle";
import { formatBand, formatDurationShort, formatScore10 } from "@/lib/utils";
import type { GradedAttempt } from "@/lib/types";

export function ResultsSummary({ attempt, retryHref, exam = "IELTS" }: { attempt: GradedAttempt; retryHref: string; exam?: "IELTS" | "THPT" }) {
  const pct = Math.round((attempt.score / Math.max(1, attempt.maxScore)) * 100);
  return (
    <div className="rounded-lg border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full bg-brand text-white">
          <span className="text-[10px] font-medium uppercase opacity-80">{exam === "THPT" ? "Điểm" : "Band"}</span>
          <span className="text-xl font-bold leading-none">{exam === "THPT" ? formatScore10(attempt.bandScore) : formatBand(attempt.bandScore)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-semibold">
            <Trophy className="h-4 w-4 text-warning" /> {attempt.score}/{attempt.maxScore} correct ({pct}%)
          </p>
          <p className="text-xs text-muted">
            Time: {formatDurationShort(attempt.timeSpentSeconds)} ·{" "}
            {exam === "THPT" ? "Thang điểm 10, mỗi câu đúng 0,25 điểm" : "Band estimated by scaling to the 40-question IELTS conversion table"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LangToggle />
          <Button asChild size="sm" variant="outline">
            {/* Full navigation so the room restarts with a fresh timer and empty answers. */}
            <a href={retryHref}>
              <RotateCcw /> Retry
            </a>
          </Button>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">
        Click a question (or its <b>Locate</b> link) to highlight the evidence. Nhấn vào câu hỏi để xem bằng chứng và giải thích chi tiết.
      </p>
    </div>
  );
}
