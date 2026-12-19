"use client";

import { Gauge, Lightbulb, MessageSquareText, Mic, Timer } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { countWords, formatDurationShort } from "@/lib/utils";
import type { EvaluationView } from "@/lib/types";
import { PronunciationCard } from "./pronunciation-card";
import { BandHero, CorrectionsList, CriteriaGrid, ModelAnswer, UpgradesTable } from "./feedback-parts";

const PART_LABEL = { PART1: "Part 1", PART2: "Part 2", PART3: "Part 3" } as const;

export function SpeakingFeedback({
  evaluation,
  notice,
  localAudio = {},
}: {
  evaluation: EvaluationView;
  notice?: string | null;
  /** questionId → object URL of recordings from this session (used when the server could not store audio). */
  localAudio?: Record<string, string>;
}) {
  const extra = evaluation.speaking;
  const m = extra?.metrics;
  const fillerList = m ? Object.entries(m.fillerBreakdown).sort((a, b) => b[1] - a[1]) : [];
  const wpmTone = !m || m.wordsPerMinute === 0 ? "text-muted" : m.wordsPerMinute >= 110 && m.wordsPerMinute <= 165 ? "text-emerald-700" : "text-amber-700";

  return (
    <div className="space-y-5">
      <BandHero evaluation={evaluation} title="Speaking evaluation · Kết quả bài nói" notice={notice} />

      {m && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <Gauge className="h-3.5 w-3.5" /> Speech rate
            </p>
            <p className={`mt-1 text-2xl font-bold ${wpmTone}`}>
              {m.wordsPerMinute} <span className="text-sm font-medium text-muted">wpm</span>
            </p>
            <p className="text-[11px] text-muted">Natural range: 110–160</p>
          </Card>
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <MessageSquareText className="h-3.5 w-3.5" /> Filler words
            </p>
            <p className={`mt-1 text-2xl font-bold ${m.fillerCount > 8 ? "text-red-600" : m.fillerCount > 3 ? "text-amber-700" : "text-emerald-700"}`}>
              {m.fillerCount}
            </p>
            <p className="truncate text-[11px] text-muted">
              {fillerList.length ? fillerList.map(([w, n]) => `"${w}" ×${n}`).join(", ") : "None detected 👏"}
            </p>
          </Card>
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <Mic className="h-3.5 w-3.5" /> Words spoken
            </p>
            <p className="mt-1 text-2xl font-bold">{m.totalWords}</p>
            <p className="text-[11px] text-muted">
              Avg: P1 {m.averageAnswerWords.PART1} · P2 {m.averageAnswerWords.PART2} · P3 {m.averageAnswerWords.PART3}
            </p>
          </Card>
          <Card className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <Timer className="h-3.5 w-3.5" /> Speaking time
            </p>
            <p className="mt-1 text-2xl font-bold">{formatDurationShort(m.speakingSeconds)}</p>
            <p className="text-[11px] text-muted">{extra?.pronunciation ? "Pronunciation scored from audio" : "Pronunciation not scored (no recording)"}</p>
          </Card>
        </div>
      )}

      <CriteriaGrid criteria={evaluation.criteria} />

      {extra?.pronunciation && (
        <PronunciationCard report={extra.pronunciation} questions={Object.fromEntries(extra.answers.map((a) => [a.questionId, a.question]))} />
      )}

      {extra && extra.tipsVi.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5 text-sm">
              <Lightbulb className="h-4 w-4 text-warning" /> Mẹo cải thiện dành cho bạn
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {extra.tipsVi.map((tip, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-warning-soft text-[11px] font-bold text-amber-700">
                    {i + 1}
                  </span>
                  {tip}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <UpgradesTable upgrades={evaluation.upgrades} title="Native-sounding phrasing · Cách nói tự nhiên hơn" thirdColumn="Vì sao tốt hơn" />
      <CorrectionsList corrections={evaluation.inlineCorrections} />
      <ModelAnswer title="Band 8 sample answer — Part 2 · Bài nói mẫu" text={evaluation.band8Rewrite} />

      {extra && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Your answers · Câu trả lời của bạn</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {extra.answers.map((a, i) => {
              const src = a.audioUrl ?? localAudio[a.questionId] ?? null;
              return (
                <div key={a.questionId} className="rounded-md border border-border p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    {PART_LABEL[a.part]} · Q{i + 1} · {formatDurationShort(a.durationSeconds)} · {countWords(a.transcript)} words
                  </p>
                  <p className="mt-1 text-sm font-medium">{a.question}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">{a.transcript || <span className="text-muted">(no answer)</span>}</p>
                  {src && <audio controls src={src} className="mt-2 h-9 w-full" preload="none" />}
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
