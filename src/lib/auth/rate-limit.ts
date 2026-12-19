import { headers } from "next/headers";

/**
 * Small in-memory fixed-window rate limiter for the auth endpoints (per server instance).
 * Good enough to slow down password guessing on a single server; use Redis/Upstash when
 * running many serverless instances.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function clientIp(): string {
  const h = headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

/** Returns true when the action is allowed, false when the limit was hit. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}
