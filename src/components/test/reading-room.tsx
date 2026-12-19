"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BookOpenText, Eraser, ListChecks, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LangToggle } from "@/components/lang-toggle";
import { useCountdown } from "@/hooks/use-countdown";
import { useStudyHeartbeat } from "@/hooks/use-study-heartbeat";
import { cn } from "@/lib/utils";
import type { ClientQuestion, GradedAttempt } from "@/lib/types";
import { ExamHeader } from "./exam-header";
import { HighlightableText, type Highlight, type TextRange } from "./highlightable-text";
import { QuestionCard } from "./question-card";
import { QuestionNavigator } from "./question-navigator";
import { ResultsSummary } from "./results-summary";
import { SubmitDialog } from "./submit-dialog";
import { useQuestionKeyboardNav } from "./use-question-keyboard-nav";

export interface RoomSection {
  id: string;
  title: string;
  instructions: string;
  passage: string;
  questionIds: string[];
}

interface ReadingRoomProps {
  test: { id: string; slug: string; title: string; durationSeconds: number };
  /** One or more passages; the passage shown follows the current question. */
  sections: RoomSection[];
  questions: ClientQuestion[];
  initialAttempt: GradedAttempt | null;
  /** IELTS: band score. THPT: Vietnamese national exam, score out of 10. */
  exam?: "IELTS" | "THPT";
}

export function ReadingRoom({ test, sections, questions, initialAttempt, exam = "IELTS" }: ReadingRoomProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const [attempt, setAttempt] = useState<GradedAttempt | null>(initialAttempt);
  const reviewing = attempt !== null;

  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    initialAttempt ? Object.fromEntries(initialAttempt.results.map((r) => [r.questionId, r.userAnswer])) : {},
  );
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [currentId, setCurrentId] = useState<string | null>(questions[0]?.id ?? null);
  const [highlightsBySection, setHighlightsBySection] = useState<Record<string, Highlight[]>>({});
  const [mobileTab, setMobileTab] = useState<"passage" | "questions">("passage");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const elapsedRef = useRef(0);

  useStudyHeartbeat();

  const submit = useCallback(async () => {
    if (submitting || reviewing) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/tests/${test.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, timeSpentSeconds: Math.round(elapsedRef.current) }),
      });
      const data = (await res.json()) as GradedAttempt & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Submission failed.");
      setAttempt(data);
      setConfirmOpen(false);
      setCurrentId(questions[0]?.id ?? null);
      router.replace(`${pathname}?attempt=${data.attemptId}`, { scroll: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }, [answers, submitting, reviewing, test.id, router, pathname, questions]);

  const { remaining, elapsed } = useCountdown({
    durationSeconds: test.durationSeconds,
    running: !reviewing,
    onExpire: () => void submit(),
  });
  elapsedRef.current = elapsed;

  const reviewById = useMemo(() => {
    if (!attempt) return null;
    return new Map(attempt.questions.map((q) => [q.id, q]));
  }, [attempt]);

  const sectionIndex = Math.max(0, currentId ? sections.findIndex((s) => s.questionIds.includes(currentId)) : 0);
  const section = sections[sectionIndex] ?? sections[0];
  const highlights = highlightsBySection[section.id] ?? [];
  const setHighlights = useCallback((h: Highlight[]) => setHighlightsBySection((prev) => ({ ...prev, [section.id]: h })), [section.id]);
  const passageRef = useRef<HTMLElement>(null);
  const shownSectionRef = useRef(section.id);
  useEffect(() => {
    if (shownSectionRef.current !== section.id) {
      shownSectionRef.current = section.id;
      passageRef.current?.scrollTo({ top: 0 });
    }
  }, [section.id]);
  const numberOf = useMemo(() => new Map(questions.map((q, i) => [q.id, i + 1])), [questions]);
  const rangeLabel = (s: RoomSection) => {
    const nums = s.questionIds.map((id) => numberOf.get(id) ?? 0).filter(Boolean);
    return nums.length ? `${Math.min(...nums)}–${Math.max(...nums)}` : "";
  };

  const evidence: TextRange | null = useMemo(() => {
    if (!reviewById || !currentId) return null;
    const quote = reviewById.get(currentId)?.evidenceQuote;
    if (!quote) return null;
    const idx = section.passage.indexOf(quote);
    return idx >= 0 ? { start: idx, end: idx + quote.length } : null;
  }, [reviewById, currentId, section.passage]);

  const selectQuestion = useCallback((id: string) => {
    setCurrentId(id);
    setMobileTab("questions");
    window.setTimeout(() => document.getElementById(`question-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 30);
  }, []);

  useQuestionKeyboardNav(questions, currentId, selectQuestion);

  const unanswered = questions.filter((q) => !(answers[q.id] ?? "").trim()).length;

  return (
    <div className="flex h-[100dvh] flex-col bg-background">
      <ExamHeader
        title={test.title}
        subtitle={reviewing ? "Review mode · Chế độ xem lại" : exam === "THPT" ? "Đề thi tốt nghiệp THPT · Tiếng Anh" : "Academic Reading"}
        remaining={reviewing ? undefined : remaining}
        confirmExit={!reviewing}
      >
        {reviewing ? (
          <LangToggle />
        ) : (
          <Button size="sm" onClick={() => setConfirmOpen(true)}>
            <Send /> <span className="hidden sm:inline">Submit</span>
          </Button>
        )}
      </ExamHeader>

      {/* Mobile pane switcher */}
      <div className="grid grid-cols-2 border-b border-border bg-white lg:hidden">
        {(["passage", "questions"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobileTab(tab)}
            className={cn(
              "flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium",
              mobileTab === tab ? "border-b-2 border-brand text-brand" : "text-muted",
            )}
          >
            {tab === "passage" ? <BookOpenText className="h-4 w-4" /> : <ListChecks className="h-4 w-4" />}
            {tab === "passage" ? "Passage" : `Questions (${questions.length})`}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-2">
        {/* Passage pane */}
        <section
          ref={passageRef}
          className={cn("scroll-pane min-h-0 border-r border-border bg-white", mobileTab === "passage" ? "block" : "hidden lg:block")}
          aria-label="Reading passage"
        >
          {sections.length > 1 && (
            <div
              className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-border bg-white/95 px-3 py-2 backdrop-blur"
              role="tablist"
            >
              {sections.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={i === sectionIndex}
                  onClick={() => {
                    const first = s.questionIds[0];
                    if (!first) return;
                    setCurrentId(first);
                    window.setTimeout(() => document.getElementById(`question-${first}`)?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
                  }}
                  className={cn(
                    "shrink-0 rounded-md px-2.5 py-1 text-xs font-medium",
                    i === sectionIndex ? "bg-brand text-white" : "text-muted hover:bg-slate-100 hover:text-ink",
                  )}
                >
                  {exam === "THPT" ? `Câu ${rangeLabel(s)}` : `Passage ${i + 1}`}
                </button>
              ))}
            </div>
          )}
          <div className="mx-auto max-w-2xl px-5 py-6 sm:px-8">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {exam === "THPT"
                    ? `Questions ${rangeLabel(section)}`
                    : sections.length > 1
                      ? `Reading Passage ${sectionIndex + 1}`
                      : "Reading Passage"}
                </p>
                <h1 className="mt-1 text-xl font-bold">{section.title}</h1>
                {exam === "THPT" && section.instructions && <p className="mt-1 text-sm italic text-muted">{section.instructions}</p>}
              </div>
              {highlights.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setHighlights([])}>
                  <Eraser /> Clear all
                </Button>
              )}
            </div>
            {!reviewing && (
              <p className="mb-4 rounded-md bg-slate-50 px-3 py-2 text-xs text-muted">
                Tip: select any text to highlight it in yellow or green · Bôi đen đoạn văn để đánh dấu.
              </p>
            )}
            <HighlightableText
              text={section.passage}
              highlights={highlights}
              onHighlightsChange={setHighlights}
              evidence={evidence}
              className="reading-prose"
            />
          </div>
        </section>

        {/* Questions pane */}
        <section className={cn("scroll-pane min-h-0", mobileTab === "questions" ? "block" : "hidden lg:block")} aria-label="Questions">
          <div className="mx-auto max-w-2xl space-y-3 px-4 py-6 sm:px-6">
            {attempt && <ResultsSummary attempt={attempt} retryHref={pathname} exam={exam} />}
            {error && <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-red-700">{error}</p>}
            {questions.map((q, i) => {
              const startsSection = sections.find((s) => s.questionIds[0] === q.id);
              return (
                <Fragment key={q.id}>
                  {startsSection && (!reviewing || sections.length > 1) && (
                    <div className="rounded-md border border-border bg-white px-4 py-3 text-sm">
                      <p className="font-semibold">Questions {rangeLabel(startsSection)}</p>
                      <p className="text-muted">{startsSection.instructions}</p>
                    </div>
                  )}
                  <QuestionCard
                    question={q}
                    number={i + 1}
                    value={answers[q.id] ?? ""}
                    onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
                    active={q.id === currentId}
                    onFocus={() => setCurrentId(q.id)}
                    flagged={flagged.has(q.id)}
                    onToggleFlag={() =>
                      setFlagged((f) => {
                        const next = new Set(f);
                        if (next.has(q.id)) next.delete(q.id);
                        else next.add(q.id);
                        return next;
                      })
                    }
                    review={
                      reviewById?.get(q.id)
                        ? { question: reviewById.get(q.id)!, result: attempt?.results.find((r) => r.questionId === q.id) }
                        : null
                    }
                    onShowEvidence={() => {
                      setCurrentId(q.id);
                      setMobileTab("passage");
                    }}
                  />
                </Fragment>
              );
            })}
            {!reviewing && (
              <Button className="w-full" onClick={() => setConfirmOpen(true)}>
                <Send /> Submit answers
              </Button>
            )}
          </div>
        </section>
      </div>

      <QuestionNavigator
        questions={questions}
        answers={answers}
        flagged={flagged}
        currentId={currentId}
        onSelect={selectQuestion}
        results={attempt?.results ?? null}
      />

      <SubmitDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        unanswered={unanswered}
        flagged={flagged.size}
        submitting={submitting}
        onConfirm={() => void submit()}
      />
    </div>
  );
}
