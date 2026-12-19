import { NextResponse } from "next/server";
import { dayKey, dayKeyOffset } from "./dates";
import { getSessionUser, requireUser } from "./auth/session";

export const DEMO_EMAIL = "demo@ieltspathway.vn";

/** Pages: the signed-in student (redirects to /login when signed out). */
export const getCurrentUser = requireUser;

/** Route handlers: the signed-in student, or null (answer with `unauthorized()`). */
export const getApiUser = getSessionUser;

export function unauthorized() {
  return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
}

/**
 * The stored streak only changes when the student studies. If the last study day is older
 * than yesterday, the streak is already broken and should be displayed as 0.
 */
export function effectiveStreak(user: { streakCount: number; lastStudyDate: Date | null }): number {
  if (!user.lastStudyDate) return 0;
  const last = dayKey(user.lastStudyDate);
  if (last === dayKey() || last === dayKeyOffset(-1)) return user.streakCount;
  return 0;
}
