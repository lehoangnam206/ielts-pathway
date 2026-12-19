import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 125 -> "02:05", 3725 -> "1:02:05" */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** 95 -> "1m 35s", 3720 -> "1h 2m" */
export function formatDurationShort(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  if (s < 60) return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  const sec = s % 60;
  return sec ? `${m}m ${sec}s` : `${m}m`;
}

export function countWords(text: string): number {
  const matches = text.trim().match(/[A-Za-zÀ-ỹ0-9]+(?:['’-][A-Za-zÀ-ỹ0-9]+)*/g);
  return matches ? matches.length : 0;
}

export function formatBand(band: number | null | undefined): string {
  if (band === null || band === undefined || Number.isNaN(band) || band <= 0) return "–";
  return band.toFixed(1);
}

/** THPT score out of 10 in Vietnamese style: 8.25 -> "8,25". */
export function formatScore10(score: number): string {
  return (Math.round(score * 100) / 100).toString().replace(".", ",");
}

export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatDateVi(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function skillLabel(skill: string): string {
  switch (skill) {
    case "LISTENING":
      return "Listening";
    case "READING":
      return "Reading";
    case "THPT":
      return "THPT";
    case "WRITING":
      return "Writing";
    case "SPEAKING":
      return "Speaking";
    default:
      return skill;
  }
}

export function practicePath(skill: string, testSlug: string): string {
  switch (skill) {
    case "READING":
      return `/practice/reading/${testSlug}`;
    case "THPT":
      return `/thpt/${testSlug}`;
    case "LISTENING":
      return `/practice/listening/${testSlug}`;
    case "WRITING":
      return `/practice/writing/${testSlug}`;
    case "SPEAKING":
    default:
      return `/practice/speaking?test=${encodeURIComponent(testSlug)}`;
  }
}

export function reviewPath(skill: string, testSlug: string, attemptId: string): string {
  const base = practicePath(skill, testSlug);
  return `${base}${base.includes("?") ? "&" : "?"}attempt=${encodeURIComponent(attemptId)}`;
}
