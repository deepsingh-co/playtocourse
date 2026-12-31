import { NextResponse } from "next/server";
import { NOINDEX_HEADERS, requireAdminApi } from "@/lib/admin-auth";
import { extractMediaFromUrl } from "@/lib/downloader";
import { parseVideoUrl } from "@/lib/embedParser";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function resolveMeta(rawUrl: string) {
  const trimmed = rawUrl.trim();
  const parsed = parseVideoUrl(trimmed);
  if (parsed.embedType === "none" || parsed.error || !parsed.canonicalUrl) {
    return NextResponse.json(
      { ok: false, error: parsed.error || "Paste a valid YouTube or Instagram video URL." },
      { status: 400, headers: NOINDEX_HEADERS },
    );
  }

  const outcome = await extractMediaFromUrl(parsed.canonicalUrl);
  if (!outcome.ok) {
    return NextResponse.json(
      {
        ok: false,
        embedType: parsed.embedType,
        canonicalUrl: parsed.canonicalUrl,
        thumbnailUrl: parsed.thumbnailUrl,
        error: outcome.error,
      },
      { status: outcome.status, headers: NOINDEX_HEADERS },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      embedType: parsed.embedType,
      platform: outcome.platform === "youtube" ? "youtube" : "insta",
      canonicalUrl: outcome.canonicalUrl,
      title: outcome.title,
      description: outcome.description,
      thumbnailUrl: outcome.thumbnailUrl || parsed.thumbnailUrl,
      author: outcome.author,
      isShort: outcome.isShort,
    },
    { status: 200, headers: NOINDEX_HEADERS },
  );
}

export async function GET(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const url = searchParams.get("url") ?? "";
  return resolveMeta(url);
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (!auth.ok) return auth.response;

  let body: { url?: unknown } = {};
  try {
    body = (await request.json()) as { url?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body." }, { status: 400, headers: NOINDEX_HEADERS });
  }
  return resolveMeta(typeof body.url === "string" ? body.url : "");
}
