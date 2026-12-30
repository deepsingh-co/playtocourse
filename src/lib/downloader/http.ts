import { isAllowedMediaUrl } from "@/lib/downloader/allowlist";

export interface SafeFetchOptions {
  headers?: Record<string, string>;
  method?: "GET" | "HEAD";
  /** Abort the request if the upstream has not responded within this many ms. */
  headerTimeoutMs?: number;
  signal?: AbortSignal;
  maxRedirects?: number;
}

export interface SafeFetchResult {
  response: Response;
  finalUrl: string;
  /** Clears the header timeout without aborting an in-progress body stream. */
  clearTimeout: () => void;
}

/**
 * Fetch a media URL with manual redirect handling: every hop must pass the
 * CDN allow-list, and the request is aborted when `signal` fires.
 */
export async function safeMediaFetch(rawUrl: string, options: SafeFetchOptions = {}): Promise<SafeFetchResult> {
  const maxRedirects = options.maxRedirects ?? 3;
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    if (!isAllowedMediaUrl(currentUrl)) {
      throw new Error("URL_NOT_ALLOWED");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.headerTimeoutMs ?? 20_000);
    const onOuterAbort = () => controller.abort();
    if (options.signal) {
      if (options.signal.aborted) controller.abort();
      else options.signal.addEventListener("abort", onOuterAbort, { once: true });
    }
    const clearTimeoutOnly = () => {
      clearTimeout(timer);
      if (options.signal) options.signal.removeEventListener("abort", onOuterAbort);
      // Do NOT keep the timer alive once headers have arrived.
    };

    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method: options.method ?? "GET",
        headers: options.headers,
        redirect: "manual",
        signal: controller.signal,
        cache: "no-store",
      });
    } catch (error) {
      clearTimeoutOnly();
      throw error;
    }

    // Manual redirects: validate the next hop before following it.
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      // Drain the tiny redirect body so the socket can be reused.
      try {
        await response.body?.cancel();
      } catch {
        // ignore
      }
      clearTimeoutOnly();
      if (!location) throw new Error("UPSTREAM_REDIRECT_WITHOUT_LOCATION");
      let next: string;
      try {
        next = new URL(location, currentUrl).toString();
      } catch {
        throw new Error("UPSTREAM_BAD_REDIRECT");
      }
      if (!isAllowedMediaUrl(next)) throw new Error("URL_NOT_ALLOWED");
      currentUrl = next;
      continue;
    }

    return { response, finalUrl: currentUrl, clearTimeout: clearTimeoutOnly };
  }

  throw new Error("TOO_MANY_REDIRECTS");
}
