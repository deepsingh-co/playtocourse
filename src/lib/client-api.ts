"use client";

/** Reads the non-HttpOnly CSRF cookie set alongside the session cookie. */
export function getCsrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|;\s*)(?:__Host-)?playtocourse_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: string; code?: string; retryAfterSeconds?: number };

/**
 * Small fetch wrapper for browser mutations: sends JSON and attaches the CSRF
 * header on every request. Never throws for HTTP errors — returns a result.
 */
export async function apiRequest<T = unknown>(
  url: string,
  options: { method?: "POST" | "PATCH" | "DELETE"; body?: unknown; signal?: AbortSignal } = {},
): Promise<ApiResult<T>> {
  const method = options.method ?? "POST";
  try {
    const res = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      signal: options.signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      body: JSON.stringify(options.body ?? {}),
    });

    let json: Record<string, unknown> = {};
    try {
      json = (await res.json()) as Record<string, unknown>;
    } catch {
      // Non-JSON response (proxy error, network gateway). Handled below.
    }

    if (res.ok) return { ok: true, status: res.status, data: json as T };

    return {
      ok: false,
      status: res.status,
      error: typeof json.error === "string" ? json.error : "Something went wrong. Please try again.",
      code: typeof json.code === "string" ? json.code : undefined,
      retryAfterSeconds: typeof json.retryAfterSeconds === "number" ? json.retryAfterSeconds : undefined,
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return { ok: false, status: 0, error: "The request was cancelled.", code: "aborted" };
    }
    return {
      ok: false,
      status: 0,
      error: "We couldn't reach the server. Check your connection and try again.",
      code: "network_error",
    };
  }
}
