import { createHmac } from "node:crypto";
import { rawClient } from "@/lib/db";

function getSecret(): string {
  const secret = process.env.APP_SECRET?.trim();
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("APP_SECRET is missing or shorter than 32 characters");
  }
  return "playtocourse-local-development-secret-do-not-use-in-production";
}

/** Pseudonymises an identifier (IP / email) before it touches the database. */
export function hashIdentifier(value: string): string {
  return createHmac("sha256", getSecret()).update(value).digest("hex").slice(0, 40);
}

export function getClientIp(req: Request): string {
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded.slice(0, 64);
  return "127.0.0.1";
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * Atomic fixed-window rate limiter backed by SQLite/libSQL.
 * The counter update happens in a single UPSERT so concurrent requests cannot
 * race past the limit.
 */
export async function consumeRateLimit(
  action: string,
  identifier: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = Date.now();
  const resetAt = now + windowMs;
  const key = `${action}:${hashIdentifier(identifier)}`;

  const result = await rawClient.execute({
    sql: `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
          ON CONFLICT(key) DO UPDATE SET
            count = CASE WHEN rate_limits.reset_at <= ? THEN 1 ELSE rate_limits.count + 1 END,
            reset_at = CASE WHEN rate_limits.reset_at <= ? THEN ? ELSE rate_limits.reset_at END
          RETURNING count, reset_at`,
    args: [key, resetAt, now, now, resetAt],
  });

  const row = result.rows[0];
  const count = Number(row?.count ?? 1);
  const rowResetAt = Number(row?.reset_at ?? resetAt);
  const allowed = count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - count),
    retryAfterSeconds: allowed ? 0 : Math.max(1, Math.ceil((rowResetAt - now) / 1000)),
  };
}

/** Best-effort cleanup of stale counters. */
export async function cleanupRateLimits(): Promise<void> {
  try {
    await rawClient.execute({
      sql: "DELETE FROM rate_limits WHERE reset_at < ?",
      args: [Date.now() - 24 * 60 * 60 * 1000],
    });
  } catch {
    // ignore
  }
}

export const RATE_LIMITS = {
  login: { limit: 10, windowMs: 15 * 60 * 1000 },
  signup: { limit: 5, windowMs: 60 * 60 * 1000 },
  importIp: { limit: 15, windowMs: 60 * 60 * 1000 },
  importUser: { limit: 25, windowMs: 24 * 60 * 60 * 1000 },
  notes: { limit: 120, windowMs: 60 * 60 * 1000 },
  quiz: { limit: 240, windowMs: 60 * 60 * 1000 },
  settings: { limit: 30, windowMs: 60 * 60 * 1000 },
} as const;
