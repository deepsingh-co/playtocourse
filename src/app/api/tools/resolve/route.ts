import { NextResponse } from "next/server";
import { DownloaderError } from "@/lib/downloader/errors";
import { checkRateLimit, getClientKey } from "@/lib/downloader/ratelimit";
import { resolveVideo } from "@/lib/downloader/resolve";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  const limit = checkRateLimit("resolve", getClientKey(request), 12, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { ok: false, code: "RATE_LIMITED", error: "Too many lookups in a minute. Please wait a moment and try again." },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(limit.retryAfter) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: "BAD_REQUEST", error: "Invalid request." }, { status: 400, headers: NO_STORE });
  }

  const rawUrl = typeof (body as { url?: unknown } | null)?.url === "string" ? (body as { url: string }).url.trim() : "";
  if (!rawUrl) {
    return NextResponse.json(
      { ok: false, code: "INVALID_URL", error: "Paste a YouTube or Instagram video link first." },
      { status: 400, headers: NO_STORE },
    );
  }
  if (rawUrl.length > 600) {
    return NextResponse.json({ ok: false, code: "INVALID_URL", error: "That URL is too long." }, { status: 400, headers: NO_STORE });
  }

  try {
    const result = await resolveVideo(rawUrl);
    return NextResponse.json(result, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof DownloaderError) {
      return NextResponse.json(
        { ok: false, code: error.code, error: error.message, hint: error.hint },
        { status: error.status, headers: NO_STORE },
      );
    }
    return NextResponse.json(
      { ok: false, code: "RESOLVE_FAILED", error: "Could not resolve this link right now. Please try again." },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function GET() {
  return NextResponse.json({ ok: false, error: "Use POST with a JSON body: { url }." }, { status: 405, headers: NO_STORE });
}
