import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";

const isProd = process.env.NODE_ENV === "production";

export const SESSION_COOKIE = isProd ? "__Host-playtocourse_session" : "playtocourse_session";
export const CSRF_COOKIE = isProd ? "__Host-playtocourse_csrf" : "playtocourse_csrf";
export const THEME_COOKIE = "playtocourse_theme";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function baseCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

function csrfCookieOptions(maxAge: number) {
  return {
    httpOnly: false,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Creates a DB-backed session and sets the session + CSRF cookies. */
export async function startSession(userId: string): Promise<void> {
  const token = newToken();
  const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
  await db.insert(sessions).values({
    id: hashToken(token),
    userId,
    expiresAt,
    createdAt: new Date().toISOString(),
  });

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, baseCookieOptions(SESSION_TTL_SECONDS));
  jar.set(CSRF_COOKIE, newToken(), csrfCookieOptions(SESSION_TTL_SECONDS));
}

/** Deletes the current session (if any) and clears auth cookies. */
export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
  }
  jar.set(SESSION_COOKIE, "", baseCookieOptions(0));
  jar.set(CSRF_COOKIE, "", csrfCookieOptions(0));
}

/** Clears only the CSRF cookie (used when login fails). */
export async function rotateCsrfCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(CSRF_COOKIE, newToken(), csrfCookieOptions(SESSION_TTL_SECONDS));
}

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  dailyMinutes: number;
  createdAt: string;
};

/** Returns the signed-in user for the current request, or null. Cached per request. */
export const getAuthUser = cache(async (): Promise<AuthUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        dailyMinutes: users.dailyMinutes,
        createdAt: users.createdAt,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, Date.now())))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Session lookup failed", error);
    return null;
  }
});

/** Removes expired sessions for a user. Best-effort housekeeping. */
export async function pruneExpiredSessions(): Promise<void> {
  try {
    const { lt } = await import("drizzle-orm");
    await db.delete(sessions).where(lt(sessions.expiresAt, Date.now()));
  } catch {
    // ignore
  }
}
