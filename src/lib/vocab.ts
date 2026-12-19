import { escapeRegExp } from "./utils";
import type { CardStatus } from "./types";

export interface StudyCard {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  definitionEn: string;
  meaningVi: string;
  exampleSentence: string;
  collocations: string[];
  bandLevel: number;
  deckTitle: string;
  progress: {
    easeFactor: number;
    interval: number;
    repetitions: number;
    lapses: number;
    status: CardStatus;
    nextReviewDate: string;
  } | null;
}

/** Finds the target word (or an inflected form of it) inside a sentence. */
export function findWordInSentence(sentence: string, word: string): { start: number; end: number } | null {
  const attempts = [
    new RegExp(`\\b${escapeRegExp(word)}\\w*`, "i"),
    new RegExp(`\\b${escapeRegExp(word.slice(0, Math.max(4, word.length - 2)))}\\w*`, "i"),
  ];
  for (const re of attempts) {
    const m = re.exec(sentence);
    if (m) return { start: m.index, end: m.index + m[0].length };
  }
  return null;
}

export function blankOut(sentence: string, word: string): string {
  const pos = findWordInSentence(sentence, word);
  if (!pos) return `${sentence} (________)`;
  return `${sentence.slice(0, pos.start)}________${sentence.slice(pos.end)}`;
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function isDue(card: StudyCard, now = Date.now()): boolean {
  return card.progress !== null && new Date(card.progress.nextReviewDate).getTime() <= now;
}
