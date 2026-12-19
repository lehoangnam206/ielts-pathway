export const SKILLS = ["LISTENING", "READING", "WRITING", "SPEAKING"] as const;
export type Skill = (typeof SKILLS)[number];

export const QUESTION_TYPES = ["MCQ", "TRUE_FALSE_NOT_GIVEN", "FILL_BLANK", "MATCHING", "SPEAKING"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export type CardStatus = "NEW" | "LEARNING" | "MASTERED";
export type Rating = "again" | "hard" | "good" | "easy";

export interface QuestionOption {
  key: string;
  text: string;
}

export interface TranscriptLine {
  start: number;
  end: number;
  speaker: string;
  text: string;
}

/** Question as sent to the browser during a test (no answers). */
export interface ClientQuestion {
  id: string;
  order: number;
  type: QuestionType;
  questionText: string;
  options: QuestionOption[];
}

/** Question with answer key, only sent in review mode. */
export interface ReviewQuestion extends ClientQuestion {
  correctAnswer: string;
  evidenceQuote: string | null;
  explanationVi: string;
  explanationEn: string;
}

export interface QuestionResult {
  questionId: string;
  userAnswer: string;
  correct: boolean;
}

export interface GradedAttempt {
  attemptId: string;
  score: number;
  maxScore: number;
  bandScore: number;
  timeSpentSeconds: number;
  completedAt: string;
  results: QuestionResult[];
  questions: ReviewQuestion[];
}

export interface CriteriaScore {
  key: string;
  name: string;
  band: number;
  feedbackEn: string;
  feedbackVi: string;
}

export interface InlineCorrection {
  original: string;
  corrected: string;
  errorType: string;
  explanationVi: string;
}

export interface VocabUpgrade {
  basicWord: string;
  band8Alternative: string;
  contextExample: string;
}

export interface SpeakingMetrics {
  totalWords: number;
  speakingSeconds: number;
  wordsPerMinute: number;
  fillerCount: number;
  fillerBreakdown: Record<string, number>;
  averageAnswerWords: Record<"PART1" | "PART2" | "PART3", number>;
}

export interface SpeakingAnswerRecord {
  questionId: string;
  part: "PART1" | "PART2" | "PART3";
  question: string;
  transcript: string;
  durationSeconds: number;
  audioUrl: string | null;
}

export interface PronunciationIssue {
  /** Word or short phrase as the candidate intended it. */
  word: string;
  /** How it actually sounded, in plain letters or IPA. */
  heardAs: string;
  /** e.g. Final consonant, Word stress, Vowel length, /θ/ sound, Ending -s/-ed, Intonation */
  issueType: string;
  tipVi: string;
}

/** Pronunciation assessment of one recorded answer (from the audio itself). */
export interface PronunciationClip {
  questionId: string;
  part: "PART1" | "PART2" | "PART3";
  seconds: number;
  band: number;
  heardTranscript: string;
  issues: PronunciationIssue[];
  strengthsEn: string;
  summaryEn: string;
  summaryVi: string;
  model: string;
}

export interface PronunciationReport {
  band: number;
  clips: PronunciationClip[];
}

export interface SpeakingExtra {
  metrics: SpeakingMetrics;
  tipsVi: string[];
  answers: SpeakingAnswerRecord[];
  notes?: string;
  /** Present when recordings were assessed by an audio-capable AI model. */
  pronunciation?: PronunciationReport | null;
}

/** Evaluation as delivered to the browser (both writing and speaking). */
export interface EvaluationView {
  id: string;
  attemptId: string;
  skill: "WRITING" | "SPEAKING";
  overallBand: number;
  criteria: CriteriaScore[];
  inlineCorrections: InlineCorrection[];
  upgrades: VocabUpgrade[];
  band8Rewrite: string;
  summaryEn: string;
  summaryVi: string;
  submission: string;
  audioUrl: string | null;
  isDemo: boolean;
  model: string;
  createdAt: string;
  speaking: SpeakingExtra | null;
}
