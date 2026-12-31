import { NextResponse } from "next/server";
import { NOINDEX_HEADERS, requireAdminApi } from "@/lib/admin-auth";
import { syncYouTubeChannels } from "@/lib/youtubeSync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function handleSync(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const channelFilter = searchParams.get("channel")?.trim() || undefined;

  const summary = await syncYouTubeChannels(channelFilter);
  return NextResponse.json(summary, {
    status: summary.ok ? 200 : 502,
    headers: NOINDEX_HEADERS,
  });
}

export async function GET(request: Request) {
  return handleSync(request);
}

export async function POST(request: Request) {
  return handleSync(request);
}
