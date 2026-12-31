import { NextResponse } from "next/server";
import {
  checkRateLimit,
  clientIpFromRequest,
  extractMediaFromUrl,
  type DownloaderPlatform,
} from "@/lib/downloader";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

async function handleInfo(request: Request, url: string, platform?: DownloaderPlatform) {
  const ip = clientIpFromRequest(request);
  const limit = checkRateLimit(`info:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many requests. Wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  if (!url.trim()) {
    return NextResponse.json({ ok: false, error: "Paste a video URL first." }, { status: 400 });
  }

  const outcome = await extractMediaFromUrl(url, platform);
  if (!outcome.ok) {
    return NextResponse.json({ ok: false, error: outcome.error }, { status: outcome.status });
  }

  return NextResponse.json(outcome, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get("url") ?? "";
  const platformRaw = searchParams.get("platform");
  const platform: DownloaderPlatform | undefined =
    platformRaw === "youtube" || platformRaw === "instagram" ? platformRaw : undefined;
  return handleInfo(request, url, platform);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON request body." }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, error: "Send a JSON object with a url field." }, { status: 400 });
  }
  const { url, platform } = body as { url?: unknown; platform?: unknown };
  const expectedPlatform: DownloaderPlatform | undefined =
    platform === "youtube" || platform === "instagram" ? platform : undefined;
  return handleInfo(request, typeof url === "string" ? url : "", expectedPlatform);
}
