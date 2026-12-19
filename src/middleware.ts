import { NextResponse, type NextRequest } from "next/server";

/**
 * First line of defence only: sends signed-out visitors to /login and keeps signed-in ones
 * away from the auth pages. Every page and API route still verifies the session in the
 * database (src/lib/auth/session.ts), so a forged cookie gets nothing.
 */
const SESSION_COOKIE = "ip_session";
const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
  const isAuthPage = AUTH_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (pathname.startsWith("/api/")) {
    if (pathname.startsWith("/api/auth/") || hasSession) return NextResponse.next();
    return NextResponse.json({ error: "Bạn cần đăng nhập." }, { status: 401 });
  }

  if (isAuthPage) return NextResponse.next();

  if (!hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|charts/|audio/|.*\\.(?:svg|png|jpg|jpeg|webp|ico|mp3)$).*)"],
};
