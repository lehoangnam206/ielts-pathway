"use client";

import { useState } from "react";
import { AlertTriangle, ArrowRight, Check, Copy, Info, MessageCircleQuestion, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { LangToggle } from "@/components/lang-toggle";
import { useTutorChat } from "@/components/chat/tutor-chat";
import { Button } from "@/components/ui/button";
import { useExplanationLang } from "@/components/providers/language-provider";
import { cn, formatBand } from "@/lib/utils";
import type { CriteriaScore, EvaluationView, InlineCorrection, VocabUpgrade } from "@/lib/types";

function bandTone(band: number) {
  if (band >= 7) return { text: "text-emerald-700", bar: "bg-success", ring: "#10B981" };
  if (band >= 6) return { text: "text-amber-700", bar: "bg-warning", ring: "#F59E0B" };
  return { text: "text-red-700", bar: "bg-danger", ring: "#EF4444" };
}

export function BandHero({ evaluation, title, notice }: { evaluation: EvaluationView; title: string; notice?: string | null }) {
  const { lang } = useExplanationLang();
  const { openChat } = useTutorChat();
  const tone = bandTone(evaluation.overallBand);
  const askTutor = () =>
    openChat({
      context: {
        evaluationId: evaluation.id,
        label: `${evaluation.skill === "SPEAKING" ? "Speaking" : "Writing"} · Band ${formatBand(evaluation.overallBand)}`,
      },
    });
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
        <div
          className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-[6px] bg-white"
          style={{ borderColor: tone.ring }}
        >
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">Overall</span>
          <span className={cn("text-3xl font-bold leading-none", tone.text)}>{formatBand(evaluation.overallBand)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{title}</h2>
            <LangToggle />
          </div>
          <p className="mt-1 text-sm leading-relaxed text-ink">{lang === "vi" ? evaluation.summaryVi : evaluation.summaryEn}</p>
          <Button type="button" size="sm" variant="outline" className="mt-3" onClick={askTutor}>
            <MessageCircleQuestion /> Hỏi AI Tutor về bài này
          </Button>
          <p className="mt-2 text-xs text-muted">
            {evaluation.isDemo ? "Demo Mode estimate (rule-based)" : `Graded by ${evaluation.model || "AI examiner"}`} ·{" "}
            {new Date(evaluation.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" })}
          </p>
        </div>
      </div>
      {(evaluation.isDemo || notice) && (
        <div className="flex items-start gap-2 border-t border-amber-200 bg-warning-soft px-5 py-2.5 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            {notice ??
              "Demo Mode: no API_KEY is configured, so this is a heuristic estimate. Add API_KEY (and BASE_URL / AI_MODEL) to .env for full AI examiner feedback."}
          </span>
        </div>
      )}
    </Card>
  );
}

export function CriteriaGrid({ criteria }: { criteria: CriteriaScore[] }) {
  const { lang } = useExplanationLang();
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {criteria.map((c) => {
        const tone = bandTone(c.band);
        return (
          <Card key={c.key} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">{c.name}</p>
              <span className={cn("text-xl font-bold", tone.text)}>{formatBand(c.band)}</span>
            </div>
            <Progress value={(c.band / 9) * 100} className="mt-2" indicatorClassName={tone.bar} />
            <p className="mt-3 text-sm leading-relaxed text-ink">{lang === "vi" ? c.feedbackVi || c.feedbackEn : c.feedbackEn || c.feedbackVi}</p>
          </Card>
        );
      })}
    </div>
  );
}

export function CorrectionsList({
  corrections,
  activeIndex,
  onSelect,
}: {
  corrections: InlineCorrection[];
  activeIndex?: number | null;
  onSelect?: (index: number) => void;
}) {
  if (corrections.length === 0) {
    return (
      <Card className="p-5 text-sm text-muted">
        <Check className="mb-1 h-5 w-5 text-success" /> No significant errors were detected. Tuyệt vời!
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Inline corrections · Sửa lỗi chi tiết ({corrections.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-2">
          {corrections.map((c, i) => (
            <li key={`${c.original}-${i}`} id={`correction-${i}`}>
              <button
                type="button"
                onClick={() => onSelect?.(i)}
                className={cn(
                  "w-full rounded-md border p-3 text-left text-sm transition-colors",
                  activeIndex === i ? "border-brand bg-brand-50" : "border-border hover:bg-slate-50",
                )}
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="rounded bg-danger-soft px-1.5 py-0.5 text-red-700 line-through decoration-red-400">{c.original}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted" />
                  <span className="rounded bg-success-soft px-1.5 py-0.5 font-medium text-emerald-800">{c.corrected}</span>
                  <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-muted">{c.errorType}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">{c.explanationVi}</p>
              </button>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}

export function UpgradesTable({
  upgrades,
  title,
  thirdColumn,
}: {
  upgrades: VocabUpgrade[];
  title: string;
  thirdColumn: string;
}) {
  if (upgrades.length === 0) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-1.5 text-sm">
          <Sparkles className="h-4 w-4 text-brand" /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <th className="py-2 pr-3 font-medium">You wrote</th>
              <th className="py-2 pr-3 font-medium">Band 8 alternative</th>
              <th className="py-2 font-medium">{thirdColumn}</th>
            </tr>
          </thead>
          <tbody>
            {upgrades.map((u, i) => (
              <tr key={`${u.basicWord}-${i}`} className="border-b border-border align-top last:border-0">
                <td className="py-2.5 pr-3 text-muted">{u.basicWord}</td>
                <td className="py-2.5 pr-3 font-semibold text-brand-700">{u.band8Alternative}</td>
                <td className="py-2.5 italic text-ink">{u.contextExample}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

export function ModelAnswer({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2">
        <CardTitle className="text-sm">{title}</CardTitle>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted hover:bg-slate-100 hover:text-ink"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Copied" : "Copy"}
        </button>
      </CardHeader>
      <CardContent className="space-y-3">
        {text.split(/\n\s*\n/).map((p, i) => (
          <p key={i} className="text-[15px] leading-relaxed text-ink">
            {p}
          </p>
        ))}
      </CardContent>
    </Card>
  );
}

export function GradingSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <Card className="flex items-center gap-4 p-5">
        <Skeleton className="h-24 w-24 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </Card>
      <p className="flex items-center justify-center gap-2 text-sm text-muted">
        <Info className="h-4 w-4 animate-pulse text-brand" /> {label}
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="space-y-3 p-4">
            <div className="flex justify-between">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-6 w-10" />
            </div>
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-5/6" />
          </Card>
        ))}
      </div>
      <Card className="space-y-2 p-4">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </Card>
    </div>
  );
}
