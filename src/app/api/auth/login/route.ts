import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { burnPasswordTime, verifyPassword } from "@/lib/auth/password";
import { pruneExpiredSessions, startSession } from "@/lib/auth/session";
import { cleanupRateLimits, consumeRateLimit, getClientIp, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { firstIssue, guardPublicMutation, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

const GENERIC_ERROR = "Email or password is incorrect.";

export async function POST(req: Request) {
  const guard = guardPublicMutation(req);
  if (guard) return guard;

  try {
    const body = await readJsonBody(req, 8 * 1024);
    if (!body.ok) return body.response;
    const parsed = loginSchema.safeParse(body.data);
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400, "validation_error");

    const { email, password } = parsed.data;
    const ip = getClientIp(req);

    // Throttle by IP and by (IP + account) so one attacker cannot lock everyone out,
    // while still making brute-forcing a single account impractical.
    const ipLimit = await consumeRateLimit("login-ip", ip, RATE_LIMITS.login.limit * 3, RATE_LIMITS.login.windowMs);
    if (!ipLimit.allowed) {
      return jsonError("Too many sign-in attempts. Please wait a few minutes and try again.", 429, "rate_limited", {
        retryAfterSeconds: ipLimit.retryAfterSeconds,
      });
    }
    const accountLimit = await consumeRateLimit(
      "login-account",
      `${ip}:${email}`,
      RATE_LIMITS.login.limit,
      RATE_LIMITS.login.windowMs,
    );
    if (!accountLimit.allowed) {
      return jsonError("Too many sign-in attempts. Please wait a few minutes and try again.", 429, "rate_limited", {
        retryAfterSeconds: accountLimit.retryAfterSeconds,
      });
    }

    const rows = await db
      .select({ id: users.id, name: users.name, email: users.email, passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    const user = rows[0];

    if (!user) {
      await burnPasswordTime(password);
      return jsonError(GENERIC_ERROR, 401, "invalid_credentials");
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return jsonError(GENERIC_ERROR, 401, "invalid_credentials");
    }

    await startSession(user.id);
    await Promise.all([pruneExpiredSessions(), cleanupRateLimits()]);

    return jsonOk({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
  } catch (error) {
    console.error("Login failed", error);
    return jsonError("We couldn't sign you in right now. Please try again.", 500, "server_error");
  }
}
