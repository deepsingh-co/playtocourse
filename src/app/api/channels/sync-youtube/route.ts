import { NextResponse } from "next/server";
import { checkRateLimit, clientIpFromRequest } from "@/lib/downloader";
import { shouldAllowPublicYouTubeSync, syncYouTubeChannels } from "@/lib/youtubeSync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Public-safe YouTube RSS sync route (`GET /api/channels/sync-youtube`).
 * Syncs ONLY the 4 official creator YouTube RSS feeds with rate limiting and
 * a global cooldown. Supports `?channel=<slug>` to sync a single channel.
 */
export async function GET(request: Request) {
  const ip = clientIpFromRequest(request);
  const limit = checkRateLimit(`yt-sync:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many sync requests. Wait a minute and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const { searchParams } = new URL(request.url);
  const channelFilter = searchParams.get("channel")?.trim() || undefined;
  const force = searchParams.get("force") === "1";

  if (!force && !channelFilter && !shouldAllowPublicYouTubeSync(30_000)) {
    return NextResponse.json(
      { ok: true, skipped: true, message: "YouTube channels were synced moments ago." },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const summary = await syncYouTubeChannels(channelFilter, { isPublicTrigger: true });
  return NextResponse.json(summary, {
    status: summary.ok ? 200 : 502,
    headers: { "Cache-Control": "no-store" },
  });
}
