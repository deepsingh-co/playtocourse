import { NextResponse } from "next/server";
import type { AuthUser } from "@/lib/auth/session";
import { getAuthUser } from "@/lib/auth/session";
import { hasValidCsrfToken, hasValidOrigin, isJsonRequest } from "@/lib/auth/csrf";

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function jsonError(
  message: string,
  status: number,
  code = "request_failed",
  extra?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json(
    { error: message, code, ...extra },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

type JsonReadResult = { ok: true; data: unknown } | { ok: false; response: NextResponse };

/** Reads a JSON body with a hard size limit. */
export async function readJsonBody(req: Request, maxBytes = 32 * 1024): Promise<JsonReadResult> {
  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return { ok: false, response: jsonError("Request body is too large.", 413, "payload_too_large") };
  }
  try {
    const text = await req.text();
    if (Buffer.byteLength(text, "utf8") > maxBytes) {
      return { ok: false, response: jsonError("Request body is too large.", 413, "payload_too_large") };
    }
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, response: jsonError("Invalid JSON body.", 400, "invalid_json") };
  }
}

function checkOriginAndJson(req: Request): NextResponse | null {
  if (!hasValidOrigin(req)) {
    return jsonError("Request origin could not be verified.", 403, "invalid_origin");
  }
  if (!isJsonRequest(req)) {
    return jsonError("Content-Type must be application/json.", 415, "invalid_content_type");
  }
  return null;
}

/** For signup/login: verifies same-origin + JSON, but no session exists yet. */
export function guardPublicMutation(req: Request): NextResponse | null {
  return checkOriginAndJson(req);
}

export type AuthGuard = { user: AuthUser; response?: never } | { user?: never; response: NextResponse };

/** For authenticated mutations: origin + JSON + session + CSRF double-submit token. */
export async function guardAuthenticatedMutation(req: Request): Promise<AuthGuard> {
  const basic = checkOriginAndJson(req);
  if (basic) return { response: basic };

  const user = await getAuthUser();
  if (!user) return { response: jsonError("Please sign in to continue.", 401, "unauthenticated") };

  const csrfOk = await hasValidCsrfToken(req);
  if (!csrfOk) return { response: jsonError("Your session token is missing or invalid. Refresh and try again.", 403, "invalid_csrf") };

  return { user };
}

export function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "Please check the details you entered.";
}
