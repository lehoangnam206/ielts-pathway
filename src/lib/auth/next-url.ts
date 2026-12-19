/** Only same-site paths are allowed as a post-login destination (blocks //evil.com and /\\evil.com). */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  return next;
}
