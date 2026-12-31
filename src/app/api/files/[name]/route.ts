import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getMockUploadsDir } from "@/lib/mock-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  md: "text/markdown; charset=utf-8",
  markdown: "text/markdown; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  skill: "text/markdown; charset=utf-8",
  zip: "application/zip",
};

/** Serves files uploaded in local mock mode (Supabase mode uses public bucket URLs instead). */
export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  const decoded = decodeURIComponent(name || "");
  if (!decoded || decoded.includes("/") || decoded.includes("\\") || decoded.includes("..") || decoded.startsWith(".")) {
    return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  }

  const dir = path.resolve(getMockUploadsDir());
  const target = path.resolve(dir, decoded);
  if (!target.startsWith(dir + path.sep)) {
    return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  }

  try {
    const bytes = await readFile(target);
    const ext = decoded.split(".").pop()?.toLowerCase() ?? "";
    const contentType = CONTENT_TYPES[ext] ?? "application/octet-stream";
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": `inline; filename="${decoded.replace(/["\\\r\n]/g, "")}"`,
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Not found." }, { status: 404 });
  }
}
