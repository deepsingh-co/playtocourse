import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { startSession, pruneExpiredSessions } from "@/lib/auth/session";
import { cleanupRateLimits, consumeRateLimit, getClientIp, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { firstIssue, guardPublicMutation, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { signupSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const guard = guardPublicMutation(req);
  if (guard) return guard;

  try {
    const ip = getClientIp(req);
    const limit = await consumeRateLimit("signup", ip, RATE_LIMITS.signup.limit, RATE_LIMITS.signup.windowMs);
    if (!limit.allowed) {
      return jsonError("Too many sign-up attempts. Please try again later.", 429, "rate_limited", {
        retryAfterSeconds: limit.retryAfterSeconds,
      });
    }

    const body = await readJsonBody(req, 8 * 1024);
    if (!body.ok) return body.response;
    const parsed = signupSchema.safeParse(body.data);
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400, "validation_error");

    const { name, email, password } = parsed.data;

    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length) {
      return jsonError(
        "An account with this email already exists. Try signing in instead.",
        409,
        "email_taken",
      );
    }

    const now = new Date().toISOString();
    const userId = randomUUID();
    const passwordHash = await hashPassword(password);

    try {
      await db.insert(users).values({
        id: userId,
        name,
        email,
        passwordHash,
        dailyMinutes: 60,
        createdAt: now,
        updatedAt: now,
      });
    } catch (error) {
      // Two simultaneous sign-ups for the same email: handle the unique constraint gracefully.
      if (error instanceof Error && /unique|constraint/i.test(error.message)) {
        return jsonError("An account with this email already exists. Try signing in instead.", 409, "email_taken");
      }
      throw error;
    }

    await startSession(userId);
    await Promise.all([pruneExpiredSessions(), cleanupRateLimits()]);

    return jsonOk({ ok: true, user: { id: userId, name, email } }, 201);
  } catch (error) {
    console.error("Signup failed", error);
    return jsonError("We couldn't create your account right now. Please try again.", 500, "server_error");
  }
}
