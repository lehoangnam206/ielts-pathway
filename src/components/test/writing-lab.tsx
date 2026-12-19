"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, FileText, PenLine, RotateCcw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCountdown } from "@/hooks/use-countdown";
import { useStudyHeartbeat } from "@/hooks/use-study-heartbeat";
import { cn, countWords } from "@/lib/utils";
import type { EvaluationView } from "@/lib/types";
import { GradingSkeleton } from "@/components/feedback/feedback-parts";
import { WritingFeedback } from "@/components/feedback/writing-feedback";
import { ExamHeader } from "./exam-header";

interface WritingLabProps {
  test: { id: string; slug: string; title: string; durationSeconds: number };
  section: {
    title: string;
    instructions: string;
    promptText: string;
    chartImageUrl: string | null;
    taskType: "TASK1" | "TASK2";
    minWords: number;
  };
  initialEvaluation: EvaluationView | null;
  aiEnabled: boolean;
}

type Phase = "writing" | "grading" | "result";

export function WritingLab({ test, section, initialEvaluation, aiEnabled }: WritingLabProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const draftKey = `ielts-pathway:draft:${test.id}`;

  const [phase, setPhase] = useState<Phase>(initialEvaluation ? "result" : "writing");
  const [essay, setEssay] = useState("");
  const [evaluation, setEvaluation] = useState<EvaluationView | null>(initialEvaluation);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [mobileTab, setMobileTab] = useState<"task" | "write">("task");
  const elapsedRef = useRef(0);

  useStudyHeartbeat(phase === "writing");

  // Restore an unsent draft.
  useEffect(() => {
    if (initialEvaluation) return;
    try {
      const saved = window.localStorage.getItem(draftKey);
      if (saved && saved.trim()) {
        setEssay(saved);
        setRestored(true);
      }
    } catch {
      // ignore
    }
  }, [draftKey, initialEvaluation]);

  // Autosave (debounced).
  useEffect(() => {
    if (phase !== "writing") return;
    const id = window.setTimeout(() => {
      try {
        if (essay.trim()) window.localStorage.setItem(draftKey, essay);
      } catch {
        // ignore
      }
    }, 600);
    return () => window.clearTimeout(id);
  }, [essay, draftKey, phase]);

  const words = countWords(essay);
  const min = section.minWords;

  const submit = useCallback(async () => {
    if (phase !== "writing") return;
    setConfirmOpen(false);
    setError(null);
    setPhase("grading");
    window.scrollTo({ top: 0 });
    try {
      const res = await fetch("/api/grade-writing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId: test.id, essay, timeSpentSeconds: Math.round(elapsedRef.current) }),
      });
      const data = (await res.json()) as { attemptId?: string; evaluation?: EvaluationView; notice?: string | null; error?: string };
      if (!res.ok || !data.evaluation || !data.attemptId) throw new Error(data.error ?? "Grading failed.");
      setEvaluation(data.evaluation);
      setNotice(data.notice ?? null);
      setPhase("result");
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
      router.replace(`${pathname}?attempt=${data.attemptId}`, { scroll: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Grading failed.");
      setPhase("writing");
    }
  }, [phase, test.id, essay, draftKey, router, pathname]);

  // Latest values for the timer's expiry callback.
  const essayRef = useRef(essay);
  essayRef.current = essay;
  const submitRef = useRef(submit);
  submitRef.current = submit;

  const { remaining, elapsed } = useCountdown({
    durationSeconds: test.durationSeconds,
    running: phase === "writing",
    onExpire: () => {
      setTimeUp(true);
      if (countWords(essayRef.current) >= 30) void submitRef.current();
    },
  });
  elapsedRef.current = elapsed;

  const counterTone = words >= min ? "text-emerald-700" : words >= min * 0.8 ? "text-amber-700" : "text-red-600";
  const barTone = words >= min ? "bg-success" : words >= min * 0.8 ? "bg-warning" : "bg-danger";

  const taskPanel = (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{section.title}</p>
        <p className="mt-1 text-sm text-muted">{section.instructions}</p>
      </div>
      <div className="rounded-lg border border-border bg-white p-4">
        {section.promptText.split(/\n\s*\n/).map((p, i) => (
          <p key={i} className={cn("text-[15px] leading-relaxed", i === 0 && "font-medium")}>
            {p}
          </p>
        ))}
      </div>
      {section.chartImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={section.chartImageUrl}
          alt="Task 1 chart"
          className="w-full rounded-lg border border-border bg-white"
        />
      )}
      <p className="text-xs text-muted">Write at least {min} words. Nên viết ít nhất {min} từ.</p>
    </div>
  );

  if (phase !== "writing") {
    return (
      <div className="min-h-[100dvh] bg-background">
        <ExamHeader title={test.title} subtitle={phase === "grading" ? "Grading… · Đang chấm bài" : "Feedback · Nhận xét"}>
          {phase === "result" && (
            <Button size="sm" variant="outline" asChild>
              {/* Full navigation resets the timer and editor. */}
              <a href={pathname}>
                <RotateCcw /> <span className="hidden sm:inline">Write again</span>
              </a>
            </Button>
          )}
        </ExamHeader>
        <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
          <details className="rounded-lg border border-border bg-white p-4 [&_summary]:cursor-pointer">
            <summary className="text-sm font-semibold">Task prompt · Đề bài</summary>
            <div className="mt-3">{taskPanel}</div>
          </details>
          {phase === "grading" || !evaluation ? (
            <GradingSkeleton
              label={aiEnabled ? "The AI examiner is reading your essay (usually 15–40 seconds)…" : "Scoring your essay in Demo Mode…"}
            />
          ) : (
            <WritingFeedback evaluation={evaluation} notice={notice} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] flex-col bg-background">
      <ExamHeader title={test.title} subtitle={`Academic Writing ${section.taskType === "TASK1" ? "Task 1" : "Task 2"}`} remaining={remaining} confirmExit={words > 0}>
        <Button size="sm" onClick={() => setConfirmOpen(true)} disabled={words < 30}>
          <Send /> <span className="hidden sm:inline">Submit for grading</span>
        </Button>
      </ExamHeader>

      <div className="grid grid-cols-2 border-b border-border bg-white lg:hidden">
        {(["task", "write"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobileTab(tab)}
            className={cn(
              "flex items-center justify-center gap-1.5 py-2.5 text-sm font-medium",
              mobileTab === tab ? "border-b-2 border-brand text-brand" : "text-muted",
            )}
          >
            {tab === "task" ? <FileText className="h-4 w-4" /> : <PenLine className="h-4 w-4" />}
            {tab === "task" ? "Task" : `Write (${words})`}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-2">
        <section className={cn("scroll-pane min-h-0 border-r border-border", mobileTab === "task" ? "block" : "hidden lg:block")}>
          <div className="mx-auto max-w-2xl px-5 py-6">{taskPanel}</div>
        </section>

        <section className={cn("flex min-h-0 flex-col bg-white", mobileTab === "write" ? "flex" : "hidden lg:flex")}>
          {(restored || error || timeUp) && (
            <div className="space-y-1 border-b border-border px-4 py-2 text-xs">
              {restored && <p className="text-brand-700">Your unsent draft was restored · Đã khôi phục bản nháp.</p>}
              {timeUp && <p className="font-medium text-red-600">Time is up! Submit when you are ready · Hết giờ!</p>}
              {error && (
                <p className="flex items-center gap-1 text-red-600">
                  <AlertCircle className="h-3.5 w-3.5" /> {error}
                </p>
              )}
            </div>
          )}
          <textarea
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            placeholder="Start writing your response here… · Bắt đầu viết bài tại đây…"
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="sentences"
            className="min-h-0 w-full flex-1 resize-none bg-white px-5 py-5 font-serif text-[17px] leading-[1.85] text-ink outline-none placeholder:font-sans placeholder:text-slate-400"
            aria-label="Essay editor"
          />
          <div className="flex items-center gap-3 border-t border-border px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <Progress value={(words / min) * 100} indicatorClassName={barTone} className="h-1.5" />
            </div>
            <span className={cn("shrink-0 text-sm font-semibold tabular-nums", counterTone)}>
              {words >= min && <CheckCircle2 className="mr-1 inline h-4 w-4" />}
              {words} / {min} words
            </span>
          </div>
        </section>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit your essay for grading?</DialogTitle>
            <DialogDescription>
              {aiEnabled
                ? "The AI examiner will score all four criteria and suggest corrections."
                : "Demo Mode: your essay will be scored by the built-in heuristic grader (add an API key for full AI feedback)."}
            </DialogDescription>
          </DialogHeader>
          {words < min && (
            <p className="rounded-md bg-warning-soft px-3 py-2 text-sm text-amber-800">
              ⚠ You have {words} words — below the {min}-word minimum, which lowers your Task {section.taskType === "TASK1" ? "Achievement" : "Response"} score.
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Keep writing
            </Button>
            <Button onClick={() => void submit()}>
              <Send /> Submit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
