import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { CSRF_COOKIE } from "./session";

export function constantTimeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length || ab.length === 0) return false;
  return timingSafeEqual(ab, bb);
}

/**
 * Verifies that a mutating request came from our own origin.
 * Browsers always send Origin on cross-origin and same-origin POST requests.
 */
export function hasValidOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  let originHost: string;
  try {
    originHost = new URL(origin).host.toLowerCase();
  } catch {
    return false;
  }
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
  const host = forwardedHost || req.headers.get("host")?.trim().toLowerCase();
  return Boolean(host) && originHost === host;
}

export function isJsonRequest(req: Request): boolean {
  const contentType = req.headers.get("content-type")?.toLowerCase() ?? "";
  return contentType.startsWith("application/json");
}

/** Double-submit cookie check for authenticated mutations. */
export async function hasValidCsrfToken(req: Request): Promise<boolean> {
  const headerToken = req.headers.get("x-csrf-token");
  if (!headerToken) return false;
  const jar = await cookies();
  const cookieToken = jar.get(CSRF_COOKIE)?.value;
  if (!cookieToken) return false;
  return constantTimeEqual(headerToken, cookieToken);
}
