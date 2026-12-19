"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Keyboard,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useCountdown } from "@/hooks/use-countdown";
import { useRecorder } from "@/hooks/use-recorder";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { useStudyHeartbeat } from "@/hooks/use-study-heartbeat";
import { cn, countWords, formatClock } from "@/lib/utils";
import type { EvaluationView, PronunciationClip } from "@/lib/types";
import { recordingToWav } from "@/lib/audio/wav";
import { GradingSkeleton } from "@/components/feedback/feedback-parts";
import { SpeakingFeedback } from "@/components/feedback/speaking-feedback";
import { ExamHeader, TimerBadge } from "./exam-header";

type PartType = "PART1" | "PART2" | "PART3";

export interface SpeakingPartView {
  id: string;
  taskType: PartType;
  title: string;
  instructions: string;
  promptText: string;
  questions: { id: string; text: string; tipVi: string }[];
}

interface Props {
  test: { id: string; title: string };
  parts: SpeakingPartView[];
  initialEvaluation: EvaluationView | null;
  aiEnabled: boolean;
}

interface AnswerDraft {
  transcript: string;
  durationSeconds: number;
  blobUrl: string | null;
  audioUrl: string | null;
}

type Stage = "intro" | "question" | "prep" | "longturn" | "review" | "grading" | "result";

const PREP_SECONDS = 60;
const LONG_TURN_SECONDS = 120;

export function SpeakingSimulator({ test, parts, initialEvaluation, aiEnabled }: Props) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const tts = useSpeechSynthesis();
  const recorder = useRecorder();
  const recognition = useSpeechRecognition("en-GB");

  const slots = useMemo(
    () =>
      parts.flatMap((part) =>
        part.questions.map((q, i) => ({ part, question: q, indexInPart: i, isFirstOfPart: i === 0 })),
      ),
    [parts],
  );

  const [stage, setStage] = useState<Stage>(initialEvaluation ? "result" : "intro");
  const [slotIndex, setSlotIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerDraft>>({});
  const [answering, setAnswering] = useState(false);
  const [examinerSpeaking, setExaminerSpeaking] = useState(false);
  const [manualText, setManualText] = useState("");
  const [notes, setNotes] = useState("");
  const [showTip, setShowTip] = useState(false);
  const [answerElapsed, setAnswerElapsed] = useState(0);
  const [evaluation, setEvaluation] = useState<EvaluationView | null>(initialEvaluation);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [gradingLabel, setGradingLabel] = useState<string | null>(null);

  const answerStartRef = useRef<number | null>(null);
  const spokenKeyRef = useRef<string | null>(null);
  const uploadsRef = useRef<Map<string, Promise<void>>>(new Map());

  useStudyHeartbeat(stage !== "result" && stage !== "grading");

  const slot = slots[slotIndex];
  const micReady = recorder.permission === "granted";
  // Typing mode: no live speech-to-text available, so the student types (or pastes) the answer.
  const manualMode = !recognition.supported || !!recognition.error;

  // ── Answer lifecycle ────────────────────────────────────────────────────
  const beginAnswer = useCallback(async () => {
    setManualText("");
    answerStartRef.current = Date.now();
    setAnswerElapsed(0);
    setAnswering(true);
    if (micReady) await recorder.start();
    if (recognition.supported) recognition.start();
  }, [micReady, recorder, recognition]);

  const uploadRecording = useCallback((questionId: string, blob: Blob) => {
    const task = (async () => {
      try {
        const form = new FormData();
        const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
        form.append("audio", blob, `answer.${ext}`);
        const res = await fetch("/api/uploads/audio", { method: "POST", body: form });
        if (!res.ok) return;
        const data = (await res.json()) as { url?: string };
        if (data.url) {
          setAnswers((prev) => (prev[questionId] ? { ...prev, [questionId]: { ...prev[questionId], audioUrl: data.url! } } : prev));
        }
      } catch {
        // Audio storage is optional; grading uses the transcript.
      } finally {
        uploadsRef.current.delete(questionId);
      }
    })();
    uploadsRef.current.set(questionId, task);
  }, []);

  const finishAnswer = useCallback(async () => {
    if (!slot) return;
    const questionId = slot.question.id;
    const recognised = recognition.listening ? recognition.stop() : recognition.transcript;
    const blob = await recorder.stop();
    const duration = answerStartRef.current ? (Date.now() - answerStartRef.current) / 1000 : 0;
    answerStartRef.current = null;
    setAnswering(false);
    const transcript = (manualMode ? manualText : recognised || manualText).trim();
    const blobUrl = blob ? URL.createObjectURL(blob) : null;
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { transcript, durationSeconds: Math.round(duration), blobUrl, audioUrl: prev[questionId]?.audioUrl ?? null },
    }));
    if (blob) uploadRecording(questionId, blob);
  }, [slot, recognition, recorder, manualMode, manualText, uploadRecording]);

  const goToSlot = useCallback(
    (index: number) => {
      tts.cancel();
      setShowTip(false);
      if (index >= slots.length) {
        setStage("review");
        return;
      }
      setSlotIndex(index);
      setStage(slots[index].part.taskType === "PART2" ? "prep" : "question");
    },
    [slots, tts],
  );

  const next = useCallback(async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (answering) await finishAnswer();
      goToSlot(slotIndex + 1);
    } finally {
      setBusy(false);
    }
  }, [busy, answering, finishAnswer, goToSlot, slotIndex]);

  // ── Examiner speech when a new question / stage begins ──────────────────
  useEffect(() => {
    if (!slot || (stage !== "question" && stage !== "prep" && stage !== "longturn")) return;
    const key = `${stage}:${slot.question.id}`;
    if (spokenKeyRef.current === key) return;
    spokenKeyRef.current = key;

    let text = "";
    if (stage === "question") {
      const partIntro =
        slot.isFirstOfPart && slot.part.taskType === "PART1"
          ? "Good morning. In this first part, I'd like to ask you some questions about yourself. "
          : slot.isFirstOfPart && slot.part.taskType === "PART3"
            ? "We've been talking about a skill you learned. I'd now like to discuss some more general questions related to this. "
            : "";
      text = partIntro + slot.question.text;
    } else if (stage === "prep") {
      text =
        "Now I'm going to give you a topic, and I'd like you to talk about it for one to two minutes. You have one minute to think about what you're going to say. You can make some notes if you wish.";
    } else {
      text = "All right. Remember, you have one to two minutes for this. Please start speaking now.";
    }

    let done = false;
    const afterSpeech = () => {
      // Ignore callbacks from a question the student has already moved past.
      if (done || spokenKeyRef.current !== key) return;
      done = true;
      setExaminerSpeaking(false);
      if (stage === "question" || stage === "longturn") void beginAnswer();
    };
    if (tts.supported) {
      setExaminerSpeaking(true);
      tts.speak(text, { rate: 0.95, onEnd: afterSpeech });
      // Safety net: some browsers never fire "end" for long utterances.
      const expectedMs = (countWords(text) / 2.3) * 1000 + 4000;
      window.setTimeout(afterSpeech, expectedMs);
    } else {
      afterSpeech();
    }
  }, [slot, stage, tts, beginAnswer]);

  // Per-answer elapsed time.
  useEffect(() => {
    if (!answering) return;
    const id = window.setInterval(() => {
      if (answerStartRef.current) setAnswerElapsed(Math.floor((Date.now() - answerStartRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [answering]);

  // If live transcription fails mid-answer, keep what was recognised so far in the typing box.
  const recognisedSoFar = recognition.transcript;
  useEffect(() => {
    if (recognition.error && answering) setManualText((prev) => prev || recognisedSoFar);
  }, [recognition.error, answering, recognisedSoFar]);

  // Part 2 timers: 1 minute preparation, then a 2-minute long turn that stops automatically.
  const prepTimer = useCountdown({
    durationSeconds: PREP_SECONDS,
    running: stage === "prep",
    onExpire: () => setStage("longturn"),
  });
  const nextRef = useRef(next);
  nextRef.current = next;
  const longTurnTimer = useCountdown({
    durationSeconds: LONG_TURN_SECONDS,
    running: stage === "longturn" && answering,
    onExpire: () => void nextRef.current(),
  });

  // ── Submission ──────────────────────────────────────────────────────────
  const answersRef = useRef(answers);
  answersRef.current = answers;

  /**
   * Sends the Part 2 long turn plus up to 3 of the longest other recordings to the audio model
   * for pronunciation scoring. Failures are skipped: grading then uses the 3 text criteria only.
   */
  const scorePronunciation = async (latest: Record<string, AnswerDraft>): Promise<PronunciationClip[]> => {
    const recorded = slots
      .map((s) => ({ slot: s, draft: latest[s.question.id] }))
      .filter((x) => x.draft?.blobUrl && x.draft.durationSeconds >= 4);
    const part2 = recorded.filter((x) => x.slot.part.taskType === "PART2");
    const others = recorded
      .filter((x) => x.slot.part.taskType !== "PART2")
      .sort((a, b) => b.draft!.durationSeconds - a.draft!.durationSeconds)
      .slice(0, 4 - part2.length);
    const picked = [...part2, ...others];
    if (picked.length === 0) return [];

    let done = 0;
    setGradingLabel(`Đang nghe phát âm của bạn (0/${picked.length})…`);
    const results = await Promise.all(
      picked.map(async ({ slot: s, draft }) => {
        try {
          const blob = await (await fetch(draft!.blobUrl!)).blob();
          const { wav } = await recordingToWav(blob, 120);
          const form = new FormData();
          form.append("audio", wav, "answer.wav");
          form.append("testId", test.id);
          form.append("questionId", s.question.id);
          const res = await fetch("/api/speaking/pronunciation", { method: "POST", body: form });
          if (!res.ok) return null;
          return (await res.json()) as PronunciationClip;
        } catch {
          return null;
        } finally {
          done += 1;
          setGradingLabel(`Đang nghe phát âm của bạn (${done}/${picked.length})…`);
        }
      }),
    );
    return results.filter((r): r is PronunciationClip => r !== null);
  };

  const submit = async () => {
    setStage("grading");
    setError(null);
    window.scrollTo({ top: 0 });
    // Give pending uploads a few seconds to finish so the recordings are stored with the attempt.
    const pending = Array.from(uploadsRef.current.values());
    if (pending.length) await Promise.race([Promise.allSettled(pending), new Promise((r) => setTimeout(r, 8000))]);
    const latest = answersRef.current;
    const pronunciation = aiEnabled ? await scorePronunciation(latest) : [];
    setGradingLabel(null);
    try {
      const res = await fetch("/api/grade-speaking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testId: test.id,
          notes: notes || undefined,
          answers: slots.map((s) => ({
            questionId: s.question.id,
            transcript: latest[s.question.id]?.transcript ?? "",
            durationSeconds: Math.min(600, latest[s.question.id]?.durationSeconds ?? 0),
            audioUrl: latest[s.question.id]?.audioUrl ?? null,
          })),
          pronunciation: pronunciation.length ? pronunciation : undefined,
        }),
      });
      const data = (await res.json()) as { attemptId?: string; evaluation?: EvaluationView; notice?: string | null; error?: string };
      if (!res.ok || !data.evaluation || !data.attemptId) throw new Error(data.error ?? "Grading failed.");
      setEvaluation(data.evaluation);
      setNotice(data.notice ?? null);
      setStage("result");
      router.replace(`${pathname}?attempt=${data.attemptId}`, { scroll: false });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Grading failed.");
      setStage("review");
    }
  };
  const localAudio = useMemo(
    () => Object.fromEntries(Object.entries(answers).filter(([, a]) => a.blobUrl).map(([id, a]) => [id, a.blobUrl as string])),
    [answers],
  );

  // ── Rendering ───────────────────────────────────────────────────────────
  const partIndex = slot ? parts.findIndex((p) => p.id === slot.part.id) : 0;
  const progressPct = stage === "review" || stage === "grading" || stage === "result" ? 100 : (slotIndex / Math.max(1, slots.length)) * 100;
  const liveText = manualMode ? manualText : recognition.transcript;

  const header = (
    <ExamHeader
      title={test.title}
      subtitle={stage === "result" ? "Feedback · Nhận xét" : "AI Speaking Simulator"}
      confirmExit={stage !== "intro" && stage !== "result"}
    >
      {stage === "result" && (
        <Button size="sm" variant="outline" asChild>
          <a href={pathname}>
            <RotateCcw /> <span className="hidden sm:inline">New attempt</span>
          </a>
        </Button>
      )}
    </ExamHeader>
  );

  if (stage === "result" || stage === "grading") {
    return (
      <div className="min-h-[100dvh] bg-background">
        {header}
        <div className="mx-auto max-w-5xl px-4 py-6">
          {stage === "grading" || !evaluation ? (
            <GradingSkeleton
              label={gradingLabel ?? (aiEnabled ? "The AI examiner is grading your answers…" : "Analysing your answers in Demo Mode…")}
            />
          ) : (
            <SpeakingFeedback evaluation={evaluation} notice={notice} localAudio={localAudio} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-background">
      {header}
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        {/* Part stepper */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs font-medium">
            {parts.map((p, i) => (
              <span
                key={p.id}
                className={cn(
                  "flex-1 rounded-full px-2 py-1 text-center",
                  stage === "review" || i < partIndex
                    ? "bg-success-soft text-emerald-700"
                    : i === partIndex && stage !== "intro"
                      ? "bg-brand text-white"
                      : "bg-slate-100 text-muted",
                )}
              >
                {p.taskType === "PART1" ? "Part 1" : p.taskType === "PART2" ? "Part 2" : "Part 3"}
              </span>
            ))}
          </div>
          <Progress value={progressPct} className="h-1.5" />
        </div>

        {stage === "intro" && (
          <Card className="space-y-5 p-6">
            <div>
              <h1 className="text-xl font-bold">Full IELTS Speaking simulation</h1>
              <p className="mt-1 text-sm text-muted">
                Khoảng 11–14 phút · Giám khảo AI đọc câu hỏi, bạn trả lời bằng giọng nói. Bài nói được ghi âm và chuyển thành văn bản để chấm điểm.
              </p>
            </div>
            <ul className="space-y-2 text-sm">
              {parts.map((p) => (
                <li key={p.id} className="flex gap-2">
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <span>
                    <b>{p.title}</b> — {p.instructions}
                  </span>
                </li>
              ))}
            </ul>

            <div className="rounded-lg border border-border p-4">
              <p className="text-sm font-semibold">Microphone check</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                {recorder.permission === "granted" ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" /> Microphone ready
                  </span>
                ) : recorder.permission === "denied" || recorder.permission === "unsupported" ? (
                  <span className="inline-flex items-center gap-1.5 text-amber-700">
                    <MicOff className="h-4 w-4" />
                    {recorder.permission === "denied" ? "Microphone blocked" : "Recording not supported"} — you can type your answers instead.
                  </span>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => void recorder.requestPermission()}>
                    <Mic /> Allow microphone
                  </Button>
                )}
                {!recognition.supported && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted">
                    <Keyboard className="h-3.5 w-3.5" /> Live transcription needs Chrome or Edge; otherwise type your answers.
                  </span>
                )}
              </div>
            </div>

            <Button size="lg" className="w-full" onClick={() => goToSlot(0)} disabled={slots.length === 0}>
              Start the test
            </Button>
          </Card>
        )}

        {slot && (stage === "question" || stage === "prep" || stage === "longturn") && (
          <>
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand">{slot.part.title}</p>
              {slot.part.taskType !== "PART2" && (
                <p className="text-xs text-muted">
                  Question {slot.indexInPart + 1} of {slot.part.questions.length}
                </p>
              )}
            </div>

            {slot.part.taskType === "PART2" ? (
              <Card className="border-2 border-brand-200 bg-white p-5">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Cue card</p>
                {slot.part.promptText.split("\n").map((line, i) => (
                  <p key={i} className={cn("text-[15px] leading-relaxed", i === 0 && "text-lg font-semibold")}>
                    {line}
                  </p>
                ))}
              </Card>
            ) : (
              <Card className="flex items-start gap-3 p-5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand">
                  <Volume2 className={cn("h-5 w-5", examinerSpeaking && "animate-pulse")} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-muted">Examiner</p>
                  <p className="mt-0.5 text-lg font-medium leading-snug">{slot.question.text}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setExaminerSpeaking(true);
                    tts.speak(slot.question.text, { onEnd: () => setExaminerSpeaking(false) });
                  }}
                  disabled={!tts.supported}
                  aria-label="Repeat the question"
                  title="Repeat question"
                >
                  <RotateCcw />
                </Button>
              </Card>
            )}

            <div>
              <button
                type="button"
                onClick={() => setShowTip((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 hover:underline"
              >
                <Lightbulb className="h-3.5 w-3.5" /> {showTip ? "Ẩn gợi ý" : "Gợi ý cách trả lời"}
              </button>
              {showTip && <p className="mt-1 rounded-md bg-warning-soft p-3 text-sm text-amber-900">{slot.question.tipVi}</p>}
            </div>

            {stage === "prep" && (
              <Card className="space-y-3 p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Preparation time · Thời gian chuẩn bị</p>
                  <TimerBadge remaining={prepTimer.remaining} />
                </div>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Scratchpad — jot down 3–5 keywords per bullet point…"
                  className="min-h-[140px] font-mono text-sm"
                  aria-label="Preparation notes"
                />
                <Button className="w-full" onClick={() => setStage("longturn")}>
                  I'm ready — start speaking now
                </Button>
              </Card>
            )}

            {(stage === "question" || stage === "longturn") && (
              <Card className="space-y-4 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {examinerSpeaking ? (
                    <span className="inline-flex items-center gap-2 text-sm text-muted">
                      <Loader2 className="h-4 w-4 animate-spin" /> Listen to the examiner…
                    </span>
                  ) : answering ? (
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-red-600">
                      <span className="relative flex h-3 w-3">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                        <span className="relative inline-flex h-3 w-3 rounded-full bg-red-500" />
                      </span>
                      {micReady ? "Recording" : "Answer now"} · {formatClock(answerElapsed)}
                    </span>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => void beginAnswer()}>
                      <Mic /> Start answering
                    </Button>
                  )}
                  {stage === "longturn" && <TimerBadge remaining={longTurnTimer.remaining} label="speaking time left" />}
                </div>

                {stage === "longturn" && notes && (
                  <details className="rounded-md bg-slate-50 p-3 text-sm">
                    <summary className="cursor-pointer text-xs font-semibold text-muted">Your notes</summary>
                    <p className="mt-2 whitespace-pre-wrap font-mono text-xs">{notes}</p>
                  </details>
                )}

                <div>
                  <p className="mb-1 text-xs font-medium text-muted">
                    {manualMode ? "Type your answer (manual mode) · Nhập câu trả lời" : "Live transcript · Bản ghi trực tiếp"}
                  </p>
                  {manualMode ? (
                    <Textarea
                      value={manualText}
                      onChange={(e) => setManualText(e.target.value)}
                      placeholder="Speak aloud while you type, or type what you would say…"
                      className="min-h-[120px]"
                      disabled={!answering}
                    />
                  ) : (
                    <div className="min-h-[96px] rounded-md border border-border bg-slate-50 p-3 text-sm leading-relaxed text-ink">
                      {liveText || <span className="text-muted">{answering ? "Start speaking — your words will appear here…" : "…"}</span>}
                    </div>
                  )}
                  {recognition.error && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-amber-700">
                      <AlertTriangle className="h-3.5 w-3.5" /> {recognition.error}
                    </p>
                  )}
                  <p className="mt-1 text-right text-xs text-muted">{countWords(liveText)} words</p>
                </div>

                <Button className="w-full" size="lg" onClick={() => void next()} disabled={busy || examinerSpeaking}>
                  {busy ? <Loader2 className="animate-spin" /> : null}
                  {slotIndex === slots.length - 1 ? "Finish test" : stage === "longturn" ? "Finish long turn" : "Next question"}
                  <ChevronRight />
                </Button>
              </Card>
            )}
          </>
        )}

        {stage === "review" && (
          <Card className="space-y-4 p-5">
            <div>
              <h2 className="text-lg font-bold">Check your transcripts · Kiểm tra lại bản ghi</h2>
              <p className="text-sm text-muted">
                Speech recognition can mishear words. Fix obvious recognition mistakes (not your grammar!) before grading.
              </p>
            </div>
            {error && <p className="rounded-md bg-danger-soft px-3 py-2 text-sm text-red-700">{error}</p>}
            {slots.map((s, i) => {
              const a = answers[s.question.id];
              return (
                <div key={s.question.id} className="space-y-1.5 rounded-md border border-border p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    {s.part.taskType.replace("PART", "Part ")} · Q{i + 1}
                  </p>
                  <p className="text-sm font-medium">{s.question.text}</p>
                  <Textarea
                    value={a?.transcript ?? ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        [s.question.id]: {
                          transcript: e.target.value,
                          durationSeconds: prev[s.question.id]?.durationSeconds ?? Math.max(20, Math.round(countWords(e.target.value) / 2.2)),
                          blobUrl: prev[s.question.id]?.blobUrl ?? null,
                          audioUrl: prev[s.question.id]?.audioUrl ?? null,
                        },
                      }))
                    }
                    className="min-h-[80px] text-sm"
                    placeholder="(no answer recorded)"
                  />
                  {a?.blobUrl && <audio controls src={a.blobUrl} className="h-9 w-full" preload="none" />}
                </div>
              );
            })}
            <Button size="lg" className="w-full" onClick={() => void submit()}>
              <Send /> Submit for {aiEnabled ? "AI" : "Demo Mode"} grading
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
