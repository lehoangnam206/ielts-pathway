"use client";

import { CheckCircle2, Flag, MapPin, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { displayCorrectAnswer } from "@/lib/scoring";
import type { ClientQuestion, QuestionResult, ReviewQuestion } from "@/lib/types";
import { useExplanationLang } from "@/components/providers/language-provider";

const TFNG = ["TRUE", "FALSE", "NOT GIVEN"] as const;
const BLANK = /_{3,}/;

interface QuestionCardProps {
  question: ClientQuestion;
  number: number;
  value: string;
  onChange: (value: string) => void;
  active: boolean;
  onFocus: () => void;
  flagged: boolean;
  onToggleFlag: () => void;
  review?: { question: ReviewQuestion; result: QuestionResult | undefined } | null;
  /** Label for the evidence button (e.g. "Locate in passage" / "Play this part"). */
  evidenceLabel?: string;
  onShowEvidence?: () => void;
}

export function QuestionCard({
  question,
  number,
  value,
  onChange,
  active,
  onFocus,
  flagged,
  onToggleFlag,
  review,
  evidenceLabel = "Locate in passage",
  onShowEvidence,
}: QuestionCardProps) {
  const { lang } = useExplanationLang();
  const reviewing = !!review;
  const correct = review?.result?.correct ?? false;
  const lines = question.questionText.split("\n");
  const stem = lines[lines.length - 1];
  const instructions = lines.slice(0, -1);

  return (
    <div
      id={`question-${question.id}`}
      onClick={onFocus}
      className={cn(
        "scroll-mt-4 rounded-lg border bg-white p-4 transition-shadow",
        active ? "border-brand shadow-[0_0_0_3px_rgba(79,70,229,0.12)]" : "border-border",
        reviewing && (correct ? "border-l-4 border-l-success" : "border-l-4 border-l-danger"),
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-sm font-bold",
            reviewing ? (correct ? "bg-success-soft text-emerald-700" : "bg-danger-soft text-red-700") : "bg-slate-100 text-ink",
          )}
        >
          {number}
        </span>
        <div className="min-w-0 flex-1 space-y-3">
          {instructions.length > 0 && <p className="text-xs font-medium text-muted">{instructions.join(" ")}</p>}

          {question.type === "FILL_BLANK" ? (
            <FillBlank stem={stem} value={value} onChange={onChange} disabled={reviewing} reviewing={reviewing} correct={correct} number={number} />
          ) : (
            <p className="text-[15px] leading-relaxed">{stem}</p>
          )}

          {question.type === "TRUE_FALSE_NOT_GIVEN" && (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Question ${number}`}>
              {TFNG.map((opt) => (
                <OptionButton
                  key={opt}
                  selected={value === opt}
                  disabled={reviewing}
                  state={reviewing ? (opt === review?.question.correctAnswer ? "correct" : value === opt ? "wrong" : "idle") : "idle"}
                  onClick={() => onChange(opt)}
                >
                  {opt}
                </OptionButton>
              ))}
            </div>
          )}

          {question.type === "MCQ" && (
            <div className="space-y-2" role="radiogroup" aria-label={`Question ${number}`}>
              {question.options.map((opt) => (
                <OptionButton
                  key={opt.key}
                  block
                  selected={value === opt.key}
                  disabled={reviewing}
                  state={reviewing ? (opt.key === review?.question.correctAnswer ? "correct" : value === opt.key ? "wrong" : "idle") : "idle"}
                  onClick={() => onChange(opt.key)}
                >
                  <span className="mr-2 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-[11px] font-bold">
                    {opt.key}
                  </span>
                  <span className="text-left">{opt.text}</span>
                </OptionButton>
              ))}
            </div>
          )}

          {question.type === "MATCHING" && (
            <select
              value={value}
              disabled={reviewing}
              onChange={(e) => onChange(e.target.value)}
              className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              aria-label={`Question ${number}`}
            >
              <option value="">Select…</option>
              {question.options.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.key}. {opt.text}
                </option>
              ))}
            </select>
          )}

          {review && (
            <div className="space-y-2 rounded-md bg-slate-50 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className={cn("inline-flex items-center gap-1 font-semibold", correct ? "text-emerald-700" : "text-red-700")}>
                  {correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                  {correct ? "Correct" : "Incorrect"}
                </span>
                <span className="text-muted">
                  Your answer: <b className="text-ink">{review.result?.userAnswer || "—"}</b>
                </span>
                {!correct && (
                  <span className="text-muted">
                    Correct answer:{" "}
                    <b className="text-emerald-700">
                      {question.type === "MCQ" || question.type === "MATCHING"
                        ? `${review.question.correctAnswer}. ${question.options.find((o) => o.key === review.question.correctAnswer)?.text ?? ""}`
                        : displayCorrectAnswer(question.type, review.question.correctAnswer)}
                    </b>
                  </span>
                )}
              </div>
              <p className="leading-relaxed text-ink">{lang === "vi" ? review.question.explanationVi : review.question.explanationEn || review.question.explanationVi}</p>
              {review.question.evidenceQuote && onShowEvidence && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShowEvidence();
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5" /> {evidenceLabel}
                </button>
              )}
            </div>
          )}
        </div>
        {!reviewing && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFlag();
            }}
            className={cn("rounded-md p-1.5 transition-colors", flagged ? "text-amber-500" : "text-slate-300 hover:text-amber-500")}
            aria-pressed={flagged}
            aria-label={flagged ? "Remove review flag" : "Flag for review"}
            title="Flag for review"
          >
            <Flag className="h-4 w-4" fill={flagged ? "currentColor" : "none"} />
          </button>
        )}
      </div>
    </div>
  );
}

function OptionButton({
  children,
  selected,
  disabled,
  onClick,
  state,
  block,
}: {
  children: React.ReactNode;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
  state: "idle" | "correct" | "wrong";
  block?: boolean;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex items-center rounded-md border px-3 py-2 text-sm font-medium transition-colors disabled:cursor-default",
        block && "flex w-full items-start",
        state === "correct" && "border-emerald-300 bg-success-soft text-emerald-800",
        state === "wrong" && "border-red-300 bg-danger-soft text-red-800",
        state === "idle" && (selected ? "border-brand bg-brand-50 text-brand-700" : "border-border bg-white hover:bg-slate-50"),
      )}
    >
      {children}
    </button>
  );
}

function FillBlank({
  stem,
  value,
  onChange,
  disabled,
  reviewing,
  correct,
  number,
}: {
  stem: string;
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  reviewing: boolean;
  correct: boolean;
  number: number;
}) {
  const input = (
    <input
      type="text"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      aria-label={`Answer for question ${number}`}
      placeholder={String(number)}
      className={cn(
        "mx-1 inline-block h-8 w-40 max-w-full rounded-md border px-2 text-center text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand",
        reviewing ? (correct ? "border-emerald-300 bg-success-soft text-emerald-800" : "border-red-300 bg-danger-soft text-red-800") : "border-slate-300 bg-white",
      )}
    />
  );
  const match = stem.match(BLANK);
  if (!match || match.index === undefined) {
    return (
      <div className="space-y-2">
        <p className="text-[15px] leading-relaxed">{stem}</p>
        {input}
      </div>
    );
  }
  return (
    <p className="text-[15px] leading-loose">
      {stem.slice(0, match.index)}
      {input}
      {stem.slice(match.index + match[0].length)}
    </p>
  );
}
