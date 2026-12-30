import { NextResponse } from "next/server";
import { isAllowedMediaUrl, upstreamHeadersFor } from "@/lib/downloader/allowlist";
import { safeMediaFetch } from "@/lib/downloader/http";
import { checkRateLimit, getClientKey } from "@/lib/downloader/ratelimit";
import { verifyToken } from "@/lib/downloader/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };

function contentDisposition(kind: "inline" | "attachment", filename: string): string {
  const fallback = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `${kind}; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

function errorResponse(status: number, error: string) {
  return NextResponse.json({ ok: false, error }, { status, headers: NO_STORE });
}

function validate(request: Request): { ok: true; url: string; filename: string; isImage: boolean; headers: Record<string, string>; inline: boolean } | { ok: false; response: Response } {
  const limit = checkRateLimit("file", getClientKey(request), 120, 60_000);
  if (!limit.ok) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Too many download requests. Please wait a moment." },
        { status: 429, headers: { ...NO_STORE, "Retry-After": String(limit.retryAfter) } },
      ),
    };
  }

  const { searchParams } = new URL(request.url);
  const payload = verifyToken(searchParams.get("t"));
  if (!payload || (payload.k !== "f" && payload.k !== "t")) {
    return { ok: false, response: errorResponse(403, "This download link is invalid or has expired. Paste the video link again.") };
  }
  if (!isAllowedMediaUrl(payload.u)) {
    return { ok: false, response: errorResponse(403, "This media host is not allowed.") };
  }

  const isImage = payload.k === "t";
  const inline = isImage && searchParams.get("inline") === "1";
  const filename = payload.n.replace(/[\\/:*?"<>|]/g, "_").slice(0, 160) || (isImage ? "thumbnail.jpg" : "video.mp4");
  return {
    ok: true,
    url: payload.u,
    filename,
    isImage,
    headers: upstreamHeadersFor(payload.u, payload.h),
    inline,
  };
}

export async function GET(request: Request) {
  const checked = validate(request);
  if (!checked.ok) return checked.response;

  try {
    const { response, clearTimeout } = await safeMediaFetch(checked.url, {
      headers: checked.headers,
      headerTimeoutMs: 20_000,
      signal: request.signal,
    });
    clearTimeout();

    if (!response.ok || !response.body) {
      try {
        await response.body?.cancel();
      } catch {
        // ignore
      }
      return errorResponse(
        502,
        "The platform refused or expired this media link. Paste the video link again to refresh the download.",
      );
    }

    const upstreamType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    const fallbackType = checked.isImage ? "image/jpeg" : "video/mp4";
    const contentType = upstreamType.startsWith(checked.isImage ? "image/" : "video/")
      ? upstreamType
      : fallbackType;

    const headers = new Headers({
      "Content-Type": contentType,
      "Content-Disposition": contentDisposition(checked.inline ? "inline" : "attachment", checked.filename),
      "Cache-Control": checked.isImage ? "private, max-age=300" : "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    const length = response.headers.get("content-length");
    if (length && /^\d+$/.test(length)) headers.set("Content-Length", length);

    return new Response(response.body, { status: 200, headers });
  } catch (error) {
    if (error instanceof Error && error.message === "URL_NOT_ALLOWED") {
      return errorResponse(403, "This media host is not allowed.");
    }
    if (request.signal.aborted) return new Response(null, { status: 499 });
    return errorResponse(502, "Could not reach the media server. Please paste the link again and retry.");
  }
}

export async function HEAD(request: Request) {
  const checked = validate(request);
  if (!checked.ok) {
    return new Response(null, { status: checked.response.status, headers: NO_STORE });
  }

  try {
    // Many CDNs (googlevideo) reject HEAD, so probe with a 1-byte ranged GET instead.
    const { response, clearTimeout } = await safeMediaFetch(checked.url, {
      headers: { ...checked.headers, Range: "bytes=0-0" },
      headerTimeoutMs: 12_000,
    });
    clearTimeout();
    const ok = response.ok || response.status === 206;
    const range = response.headers.get("content-range") ?? "";
    const total = /bytes\s+\d+-\d+\/(\d+)/i.exec(range)?.[1] ?? response.headers.get("content-length") ?? "";
    const type = (response.headers.get("content-type") ?? "").split(";")[0].trim();
    try {
      await response.body?.cancel();
    } catch {
      // ignore
    }
    if (!ok) return new Response(null, { status: 502, headers: NO_STORE });
    return new Response(null, {
      status: 200,
      headers: {
        ...NO_STORE,
        "Content-Type": type || (checked.isImage ? "image/jpeg" : "video/mp4"),
        ...(total && /^\d+$/.test(total) ? { "X-File-Size": total } : {}),
      },
    });
  } catch {
    return new Response(null, { status: 502, headers: NO_STORE });
  }
}
