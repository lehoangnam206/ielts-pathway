/**
 * IELTS scoring helpers: answer normalisation, raw-score → band conversion and band rounding.
 * Pure functions (no DB access) so they can be shared by API routes, the seed script and the UI.
 */

const TFNG_ALIASES: Record<string, string> = {
  t: "TRUE",
  true: "TRUE",
  yes: "TRUE",
  f: "FALSE",
  false: "FALSE",
  no: "FALSE",
  ng: "NOT GIVEN",
  "not given": "NOT GIVEN",
  notgiven: "NOT GIVEN",
};

/** Lower-case, trim, collapse inner whitespace, unify quotes, strip edge punctuation. */
export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[\s"'.,;:!?()[\]]+|[\s"'.,;:!?()[\]]+$/g, "");
}

/** A more forgiving form used as a second pass: removes all punctuation and currency symbols. */
function looseForm(value: string): string {
  return normalizeAnswer(value)
    .replace(/[£$€₫]/g, "")
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isAnswerCorrect(type: string, userAnswer: string | undefined | null, correctAnswer: string): boolean {
  if (!userAnswer || !userAnswer.trim()) return false;

  if (type === "TRUE_FALSE_NOT_GIVEN") {
    const user = TFNG_ALIASES[normalizeAnswer(userAnswer)] ?? userAnswer.trim().toUpperCase();
    const correct = TFNG_ALIASES[normalizeAnswer(correctAnswer)] ?? correctAnswer.trim().toUpperCase();
    return user === correct;
  }

  if (type === "MCQ" || type === "MATCHING") {
    return normalizeAnswer(userAnswer) === normalizeAnswer(correctAnswer);
  }

  // FILL_BLANK: alternatives separated by "|", case-insensitive and whitespace-tolerant.
  const alternatives = correctAnswer.split("|").map((a) => a.trim()).filter(Boolean);
  const user = normalizeAnswer(userAnswer);
  const userLoose = looseForm(userAnswer);
  return alternatives.some((alt) => normalizeAnswer(alt) === user || (userLoose.length > 0 && looseForm(alt) === userLoose));
}

/** First accepted answer, for display. */
export function displayCorrectAnswer(type: string, correctAnswer: string): string {
  if (type === "FILL_BLANK") return correctAnswer.split("|")[0]?.trim() ?? correctAnswer;
  return correctAnswer;
}

// Academic Reading (40 questions) — standard published conversion bands.
const READING_TABLE: [number, number][] = [
  [39, 9.0], [37, 8.5], [35, 8.0], [33, 7.5], [30, 7.0], [27, 6.5], [23, 6.0],
  [19, 5.5], [15, 5.0], [13, 4.5], [10, 4.0], [8, 3.5], [6, 3.0], [4, 2.5], [2, 2.0], [1, 1.0],
];

// Listening (40 questions).
const LISTENING_TABLE: [number, number][] = [
  [39, 9.0], [37, 8.5], [35, 8.0], [32, 7.5], [30, 7.0], [26, 6.5], [23, 6.0],
  [18, 5.5], [16, 5.0], [13, 4.5], [10, 4.0], [8, 3.5], [6, 3.0], [4, 2.5], [2, 2.0], [1, 1.0],
];

/**
 * Converts a raw score to an IELTS band. Practice sets shorter than 40 questions are scaled
 * proportionally to a 40-question equivalent first, so the result is an estimate.
 */
export function rawToBand(skill: "READING" | "LISTENING", score: number, maxScore: number): number {
  if (maxScore <= 0 || score <= 0) return 0;
  const scaled = Math.round((score / maxScore) * 40);
  const table = skill === "READING" ? READING_TABLE : LISTENING_TABLE;
  for (const [min, band] of table) {
    if (scaled >= min) return band;
  }
  return 0;
}

/** Rounds to the nearest half band, clamped to 0–9. */
export function roundToHalf(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(9, Math.max(0, Math.round(value * 2) / 2));
}

/**
 * Official IELTS overall rounding: the mean of the criteria/skills is rounded to the nearest
 * half band, with .25 rounding up to .5 and .75 rounding up to the next whole band.
 */
export function overallFromCriteria(bands: number[]): number {
  const valid = bands.filter((b) => Number.isFinite(b) && b > 0);
  if (valid.length === 0) return 0;
  const mean = valid.reduce((sum, b) => sum + b, 0) / valid.length;
  // Math.round(x * 2) / 2 already rounds .25 → .5 and .75 → 1.0 (ties go up).
  return roundToHalf(mean + 1e-9);
}

export function bandColor(band: number, target: number): "success" | "warning" | "danger" {
  if (band >= target) return "success";
  if (band >= target - 1) return "warning";
  return "danger";
}
