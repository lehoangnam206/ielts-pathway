"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Lightbulb, RotateCcw, Trophy, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { blankOut, shuffle, type StudyCard } from "@/lib/vocab";

const QUIZ_LENGTH = 10;

interface QuizQuestion {
  card: StudyCard;
  sentence: string;
  options: string[];
}

function buildQuiz(cards: StudyCard[]): QuizQuestion[] {
  const pool = shuffle(cards).slice(0, Math.min(QUIZ_LENGTH, cards.length));
  return pool.map((card) => {
    const distractors = shuffle(cards.filter((c) => c.id !== card.id && c.word !== card.word))
      .slice(0, 3)
      .map((c) => c.word);
    return { card, sentence: blankOut(card.exampleSentence, card.word), options: shuffle([card.word, ...distractors]) };
  });
}

/** Multiple-choice context fill-in: choose the word that completes the example sentence. */
export function QuickQuiz({ cards }: { cards: StudyCard[] }) {
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [mistakes, setMistakes] = useState<StudyCard[]>([]);

  // Build on the client only (random order) to avoid hydration mismatches.
  useEffect(() => {
    setQuiz(buildQuiz(cards));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const current = quiz[index];
  const finished = quiz.length > 0 && index >= quiz.length;
  const enoughCards = cards.length >= 4;

  const restart = () => {
    setQuiz(buildQuiz(cards));
    setIndex(0);
    setChosen(null);
    setScore(0);
    setShowHint(false);
    setMistakes([]);
  };

  const answer = useCallback(
    (option: string) => {
      if (!current || chosen) return;
      setChosen(option);
      if (option === current.card.word) setScore((s) => s + 1);
      else setMistakes((m) => [...m, current.card]);
    },
    [current, chosen],
  );

  const next = useCallback(() => {
    setIndex((i) => i + 1);
    setChosen(null);
    setShowHint(false);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!current) return;
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "BUTTON"].includes(target.tagName) && e.key === "Enter") return;
      const n = Number(e.key);
      if (!chosen && n >= 1 && n <= current.options.length) answer(current.options[n - 1]);
      else if (chosen && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, chosen, answer, next]);

  const pct = useMemo(() => (quiz.length ? (Math.min(index, quiz.length) / quiz.length) * 100 : 0), [index, quiz.length]);

  if (!enoughCards) {
    return <Card className="p-8 text-center text-sm text-muted">The quiz needs at least 4 words in this deck.</Card>;
  }

  if (quiz.length === 0) {
    return <Card className="h-64 animate-pulse bg-slate-100" />;
  }

  if (finished) {
    return (
      <Card className="p-8 text-center">
        <Trophy className="mx-auto h-12 w-12 text-warning" />
        <h2 className="mt-3 text-xl font-bold">
          {score}/{quiz.length} correct
        </h2>
        <p className="mt-1 text-sm text-muted">
          {score === quiz.length ? "Xuất sắc! Bạn đã nắm vững tất cả các từ." : "Hãy ôn lại các từ bạn chọn sai bên dưới."}
        </p>
        {mistakes.length > 0 && (
          <ul className="mx-auto mt-5 max-w-md space-y-2 text-left">
            {mistakes.map((m) => (
              <li key={m.id} className="rounded-md border border-red-200 bg-danger-soft px-3 py-2 text-sm">
                <span className="font-semibold">{m.word}</span> <span className="text-muted">— {m.meaningVi}</span>
              </li>
            ))}
          </ul>
        )}
        <Button className="mt-6" onClick={restart}>
          <RotateCcw /> New quiz
        </Button>
      </Card>
    );
  }

  const isCorrect = chosen === current.card.word;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Progress value={pct} />
        <span className="shrink-0 text-xs font-medium text-muted">
          {index + 1}/{quiz.length}
        </span>
      </div>
      <Card className="p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Choose the word that best completes the sentence</p>
        <p className="mt-3 text-lg leading-relaxed">{current.sentence}</p>
        <div className="mt-3">
          {showHint ? (
            <p className="text-sm text-amber-700">
              Gợi ý: <span className="font-medium">{current.card.meaningVi}</span> ({current.card.partOfSpeech})
            </p>
          ) : (
            !chosen && (
              <button type="button" onClick={() => setShowHint(true)} className="inline-flex items-center gap-1 text-sm text-muted hover:text-amber-600">
                <Lightbulb className="h-4 w-4" /> Show Vietnamese hint
              </button>
            )
          )}
        </div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {current.options.map((option, i) => {
            const isAnswer = option === current.card.word;
            const isChosen = option === chosen;
            return (
              <button
                key={option}
                type="button"
                onClick={() => answer(option)}
                disabled={!!chosen}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors",
                  !chosen && "border-border bg-white hover:border-brand hover:bg-brand-50",
                  chosen && isAnswer && "border-emerald-300 bg-success-soft text-emerald-800",
                  chosen && isChosen && !isAnswer && "border-red-300 bg-danger-soft text-red-800",
                  chosen && !isAnswer && !isChosen && "border-border bg-white opacity-60",
                )}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs">{i + 1}</span>
                {option}
                {chosen && isAnswer && <CheckCircle2 className="ml-auto h-4 w-4 text-success" />}
                {chosen && isChosen && !isAnswer && <XCircle className="ml-auto h-4 w-4 text-danger" />}
              </button>
            );
          })}
        </div>
        {chosen && (
          <div className={cn("mt-4 rounded-md p-3 text-sm", isCorrect ? "bg-success-soft" : "bg-danger-soft")}>
            <p className="font-semibold">{isCorrect ? "Chính xác!" : `Đáp án đúng: ${current.card.word}`}</p>
            <p className="mt-1 text-ink">
              <b>{current.card.word}</b> {current.card.ipa} — {current.card.meaningVi}. {current.card.definitionEn}
            </p>
          </div>
        )}
      </Card>
      {chosen && (
        <Button className="w-full" size="lg" onClick={next}>
          {index + 1 === quiz.length ? "See results" : "Next question"} <span className="text-xs opacity-70">(Enter)</span>
        </Button>
      )}
    </div>
  );
}
