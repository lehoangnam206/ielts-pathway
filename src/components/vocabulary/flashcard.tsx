"use client";

import { Volume2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { findWordInSentence, type StudyCard } from "@/lib/vocab";

interface FlashcardProps {
  card: StudyCard;
  flipped: boolean;
  onFlip: () => void;
  onSpeak: (text: string) => void;
  speechSupported: boolean;
}

function HighlightedExample({ sentence, word }: { sentence: string; word: string }) {
  const pos = findWordInSentence(sentence, word);
  if (!pos) return <>{sentence}</>;
  return (
    <>
      {sentence.slice(0, pos.start)}
      <mark className="rounded bg-brand-100 px-0.5 font-semibold text-brand-700">{sentence.slice(pos.start, pos.end)}</mark>
      {sentence.slice(pos.end)}
    </>
  );
}

/** 3D flip card: word + IPA on the front; Vietnamese meaning, definition, example and collocations on the back. */
export function Flashcard({ card, flipped, onFlip, onSpeak, speechSupported }: FlashcardProps) {
  const status = card.progress?.status ?? "NEW";

  const speakButton = (text: string, label: string, size: "sm" | "lg" = "sm") => (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSpeak(text);
      }}
      disabled={!speechSupported}
      aria-label={label}
      title={speechSupported ? label : "Text-to-speech is not supported in this browser"}
      className={cn(
        "inline-flex items-center justify-center rounded-full text-brand transition-colors hover:bg-brand-50 disabled:opacity-40",
        size === "lg" ? "h-11 w-11 border border-brand-200" : "h-8 w-8",
      )}
    >
      <Volume2 className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} />
    </button>
  );

  return (
    <div className="perspective-1000 w-full">
      <div
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Show the word" : "Show the meaning"}
        onClick={onFlip}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onFlip();
          }
        }}
        className={cn(
          "preserve-3d relative h-[360px] w-full cursor-pointer rounded-xl transition-transform duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:h-[340px]",
          flipped && "rotate-y-180",
        )}
      >
        {/* Front */}
        <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-border bg-white p-6 shadow-sm">
          <div className="absolute left-4 top-4 flex gap-1.5">
            <Badge variant={status === "MASTERED" ? "success" : status === "LEARNING" ? "warning" : "secondary"}>
              {status === "NEW" ? "New" : status === "LEARNING" ? "Learning" : "Mastered"}
            </Badge>
            <Badge variant="outline">Band {card.bandLevel.toFixed(1)}</Badge>
          </div>
          <span className="absolute right-4 top-4 max-w-[45%] truncate text-xs text-muted">{card.deckTitle}</span>
          <p className="text-center text-4xl font-bold tracking-tight sm:text-5xl">{card.word}</p>
          <p className="mt-3 font-mono text-lg text-muted">{card.ipa}</p>
          <p className="mt-1 text-sm italic text-muted">{card.partOfSpeech}</p>
          <div className="mt-5">{speakButton(card.word, `Pronounce ${card.word}`, "lg")}</div>
          <p className="absolute bottom-4 text-xs text-muted">
            Click or press <kbd className="rounded border border-border bg-slate-50 px-1">Space</kbd> to reveal
          </p>
        </div>

        {/* Back */}
        <div className="backface-hidden rotate-y-180 scroll-pane absolute inset-0 rounded-xl border border-brand-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xl font-bold">
                {card.word} <span className="font-mono text-sm font-normal text-muted">{card.ipa}</span>
              </p>
              <p className="mt-1 text-lg font-semibold text-brand-700">{card.meaningVi}</p>
            </div>
            {speakButton(card.word, `Pronounce ${card.word}`)}
          </div>
          <p className="mt-2 text-sm text-ink">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">Definition · </span>
            {card.definitionEn}
          </p>
          <div className="mt-3 rounded-md bg-slate-50 p-3">
            <div className="flex items-start gap-2">
              <p className="flex-1 text-sm italic leading-relaxed text-ink">
                “<HighlightedExample sentence={card.exampleSentence} word={card.word} />”
              </p>
              {speakButton(card.exampleSentence, "Read the example sentence")}
            </div>
          </div>
          {card.collocations.length > 0 && (
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Collocations</p>
              <div className="flex flex-wrap gap-1.5">
                {card.collocations.map((c) => (
                  <span key={c} className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
