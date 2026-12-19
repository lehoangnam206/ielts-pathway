"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { FileText, Headphones, ListChecks, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LangToggle } from "@/components/lang-toggle";
import { useAudioEngine } from "@/hooks/use-audio-engine";
import { useCountdown } from "@/hooks/use-countdown";
import { useStudyHeartbeat } from "@/hooks/use-study-heartbeat";
import { cn } from "@/lib/utils";
import type { ClientQuestion, GradedAttempt, TranscriptLine } from "@/lib/types";
import { AudioController } from "./audio-controller";
import { ExamHeader } from "./exam-header";
import { QuestionCard } from "./question-card";
import { QuestionNavigator } from "./question-navigator";
import { ResultsSummary } from "./results-summary";
import { SubmitDialog } from "./submit-dialog";
import { TranscriptView } from "./transcript-view";
import { useQuestionKeyboardNav } from "./use-question-keyboard-nav";

interface ListeningRoomProps {
  test: { id: string; slug: string; title: string; durationSeconds: number };
  section: { title: string; instructions: string; audioUrl: string | null; transcript: TranscriptLine[] };
  questions: ClientQuestion[];
  initialAttempt: GradedAttempt | null;
}

export function ListeningRoom({ test, section, questions, initialAttempt }: ListeningRoomProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const engine = useAudioEngine({ audioUrl: section.audioUrl, transcript: section.transcript });

  const [attempt, setAttempt] = useState<GradedAttempt | null>(initialAttempt);
  const reviewing = attempt !== null;
  const [answers, setAnswers] = useState<Record<string, string>>(() =>
    initialAttempt ? Object.fromEntries(initialAttempt.results.map((r) => [r.questionId, r.userAnswer])) : {},
  );
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [currentId, setCurrentId] = useState<string | null>(questions[0]?.id ?? null);
  const [mobileTab, setMobileTab] = useState<"questions" | "transcript">("questions");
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
      engine.pause();
      setAttempt(data);
      setConfirmOpen(false);
      router.replace(`${pathname}?attempt=${data.attemptId}`, { scroll: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }, [answers, submitting, reviewing, test.id, router, pathname, engine]);

  const { remaining, elapsed } = useCountdown({
    durationSeconds: test.durationSeconds,
    running: !reviewing,
    onExpire: () => void submit(),
  });
  elapsedRef.current = elapsed;

  const reviewById = useMemo(() => (attempt ? new Map(attempt.questions.map((q) => [q.id, q])) : null), [attempt]);
  const keywords = useMemo(
    () => (attempt ? attempt.questions.map((q) => q.evidenceQuote).filter((q): q is string => !!q) : []),
    [attempt],
  );
  const activeKeyword = (currentId && reviewById?.get(currentId)?.evidenceQuote) || null;

  const selectQuestion = useCallback((id: string) => {
    setCurrentId(id);
    setMobileTab("questions");
    window.setTimeout(() => document.getElementById(`question-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 30);
  }, []);
  useQuestionKeyboardNav(questions, currentId, selectQuestion);

  const playEvidence = (questionId: string) => {
    const quote = reviewById?.get(questionId)?.evidenceQuote;
    if (!quote) return;
    const line = section.transcript.find((l) => l.text.includes(quote));
    setCurrentId(questionId);
    setMobileTab("transcript");
    if (line) {
      engine.seek(line.start);
      if (!engine.playing) window.setTimeout(() => engine.play(), 50);
    }
  };

  const unanswered = questions.filter((q) => !(answers[q.id] ?? "").trim()).length;

  const questionList = (
    <div className="space-y-3">
      {attempt && <ResultsSummary attempt={attempt} retryHref={pathname} />}
      {!reviewing && (
        <div className="rounded-md border border-border bg-white px-4 py-3 text-sm">
          <p className="flex items-center gap-1.5 font-semibold">
            <Headphones className="h-4 w-4 text-brand" /> {section.title}
          </p>
          <p className="mt-1 text-muted">{section.instructions}</p>
          <p className="mt-2 text-xs text-muted">
            Press play to start. Trong bài thi thật bạn chỉ được nghe một lần — hãy thử không tua lại để luyện phản xạ.
          </p>
        </div>
      )}
      {error && <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-red-700">{error}</p>}
      {questions.map((q, i) => (
        <QuestionCard
          key={q.id}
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
          evidenceLabel="Play this part of the recording"
          onShowEvidence={() => playEvidence(q.id)}
        />
      ))}
      {!reviewing && (
        <Button className="w-full" onClick={() => setConfirmOpen(true)}>
          <Send /> Submit answers
        </Button>
      )}
    </div>
  );

  return (
    <div className="flex h-[100dvh] flex-col bg-background">
      <ExamHeader
        title={test.title}
        subtitle={reviewing ? "Review mode · transcript unlocked" : "IELTS Listening"}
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
      <AudioController engine={engine} />

      {reviewing ? (
        <>
          <div className="grid grid-cols-2 border-b border-border bg-white lg:hidden">
            {(["questions", "transcript"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMobileTab(tab)}
                className={cn(
                  "flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium",
                  mobileTab === tab ? "border-b-2 border-brand text-brand" : "text-muted",
                )}
              >
                {tab === "questions" ? <ListChecks className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                {tab === "questions" ? "Questions" : "Transcript"}
              </button>
            ))}
          </div>
          <div className="grid min-h-0 flex-1 lg:grid-cols-2">
            <section className={cn("scroll-pane min-h-0", mobileTab === "questions" ? "block" : "hidden lg:block")}>
              <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6">{questionList}</div>
            </section>
            <section
              className={cn("scroll-pane min-h-0 border-l border-border bg-white", mobileTab === "transcript" ? "block" : "hidden lg:block")}
              aria-label="Transcript"
            >
              <div className="mx-auto max-w-2xl px-3 py-6 sm:px-5">
                <p className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-muted">Transcript</p>
                <p className="mb-3 px-3 text-xs text-muted">Click any line to replay it · Nhấn vào câu để nghe lại đoạn đó</p>
                <TranscriptView
                  lines={section.transcript}
                  currentTime={engine.currentTime}
                  playing={engine.playing}
                  onSeek={(t) => {
                    engine.seek(t);
                    if (!engine.playing) window.setTimeout(() => engine.play(), 50);
                  }}
                  keywords={keywords}
                  activeKeyword={activeKeyword}
                />
              </div>
            </section>
          </div>
        </>
      ) : (
        <section className="scroll-pane min-h-0 flex-1">
          <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">{questionList}</div>
        </section>
      )}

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
