import type { CardStatus, Rating } from "./types";

/**
 * SM-2 spaced repetition (SuperMemo 2) with a short learning step for "Again".
 *
 * Quality mapping:  Again = 1 (fail), Hard = 3, Good = 4, Easy = 5.
 * Ease factor update (SM-2):  EF' = EF + (0.1 − (5 − q) × (0.08 + (5 − q) × 0.02)),  EF ≥ 1.3
 *   → Hard −0.14, Good ±0, Easy +0.10. A failed review lowers EF by 0.20 (Anki-style) and
 *     restarts the repetition count with a 1-minute relearning step.
 * Intervals are stored in (fractional) days: 1 minute = 1/1440 day.
 *
 * For a brand-new card the four buttons therefore read: Again <1m · Hard 12h · Good 1d · Easy 4d.
 */

export const ONE_MINUTE = 1 / 1440;
export const MASTERED_INTERVAL_DAYS = 21;
const MIN_EASE = 1.3;
const QUALITY: Record<Rating, number> = { again: 1, hard: 3, good: 4, easy: 5 };

export interface SrsState {
  easeFactor: number;
  interval: number;
  repetitions: number;
  lapses: number;
}

export interface SrsResult extends SrsState {
  status: CardStatus;
  nextReviewDate: Date;
}

export const INITIAL_SRS_STATE: SrsState = { easeFactor: 2.5, interval: 0, repetitions: 0, lapses: 0 };

function roundToMinute(days: number): number {
  return Math.max(ONE_MINUTE, Math.round(days * 1440) / 1440);
}

export function schedule(state: SrsState, rating: Rating, now: Date = new Date()): SrsResult {
  const q = QUALITY[rating];
  let { easeFactor, interval, repetitions, lapses } = state;

  if (rating === "again") {
    repetitions = 0;
    lapses += 1;
    easeFactor = Math.max(MIN_EASE, easeFactor - 0.2);
    interval = ONE_MINUTE;
  } else {
    const previous = interval;
    repetitions += 1;
    easeFactor = Math.max(MIN_EASE, easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));

    if (rating === "hard") {
      interval = repetitions === 1 ? 0.5 : Math.max(1, previous * 1.2);
    } else if (rating === "good") {
      if (repetitions === 1) interval = 1;
      else if (repetitions === 2) interval = Math.max(6, previous * 1.5);
      else interval = Math.max(previous + 1, previous * easeFactor);
    } else {
      // easy
      if (repetitions === 1) interval = 4;
      else interval = Math.max(previous + 2, previous * easeFactor * 1.3);
    }
  }

  interval = roundToMinute(interval);
  const status: CardStatus = interval >= MASTERED_INTERVAL_DAYS ? "MASTERED" : "LEARNING";
  const nextReviewDate = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);

  return {
    easeFactor: Math.round(easeFactor * 100) / 100,
    interval,
    repetitions,
    lapses,
    status,
    nextReviewDate,
  };
}

export function formatInterval(days: number): string {
  const minutes = Math.round(days * 1440);
  if (minutes < 60) return minutes <= 1 ? "<1m" : `${minutes}m`;
  const hours = Math.round(days * 24);
  if (hours < 24) return `${hours}h`;
  if (days < 30) return `${Math.round(days)}d`;
  if (days < 365) return `${Math.round(days / 30)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}

export function previewIntervals(state: SrsState, now: Date = new Date()): Record<Rating, string> {
  return {
    again: formatInterval(schedule(state, "again", now).interval),
    hard: formatInterval(schedule(state, "hard", now).interval),
    good: formatInterval(schedule(state, "good", now).interval),
    easy: formatInterval(schedule(state, "easy", now).interval),
  };
}
