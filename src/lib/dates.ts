export const APP_TIME_ZONE = "Asia/Ho_Chi_Minh";

const keyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar day in Vietnam time as "YYYY-MM-DD". */
export function dayKey(date: Date = new Date()): string {
  return keyFormatter.format(date);
}

export function dayKeyOffset(offsetDays: number, from: Date = new Date()): string {
  return dayKey(new Date(from.getTime() + offsetDays * 24 * 60 * 60 * 1000));
}

/** The last `count` day keys, oldest first, ending today. */
export function lastNDayKeys(count: number, from: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i--) keys.push(dayKeyOffset(-i, from));
  return keys;
}

/** Short weekday label ("Mon") for a day key. */
export function weekdayLabel(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 5)); // 12:00 in Vietnam
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: APP_TIME_ZONE }).format(date);
}

/** Start of today (00:00 Vietnam time) as a Date. */
export function startOfToday(now: Date = new Date()): Date {
  const [y, m, d] = dayKey(now).split("-").map(Number);
  // Vietnam is UTC+7 with no daylight saving time.
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0) - 7 * 60 * 60 * 1000);
}
