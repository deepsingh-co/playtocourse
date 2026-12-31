import { spawn } from "node:child_process";
import { createReadStream } from "node:fs";
import { unlink, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { Readable } from "node:stream";
import { NextResponse } from "next/server";
import { getExtractorEnv } from "@/lib/config";
import {
  checkRateLimit,
  clientIpFromRequest,
  isAllowedDownloadTarget,
  isSafePublicHttpsUrl,
  verifyStreamToken,
} from "@/lib/downloader";
import { parseVideoUrl } from "@/lib/embedParser";
import { safeFileName } from "@/lib/format";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_VIDEO_BYTES = 200 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 35_000;

function attachmentFilename(rawName: string, fallbackExt: string): string {
  const base = safeFileName(rawName).slice(0, 80) || "play-to-course-media";
  return base.includes(".") ? base : `${base}.${fallbackExt}`;
}

async function streamViaProxy(target: URL, requestedFilename: string, forcedExt: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const upstream = await fetch(target.toString(), {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      redirect: "manual",
      signal: controller.signal,
      cache: "no-store",
    });

    let finalRes = upstream;
    if (upstream.status >= 300 && upstream.status < 400) {
      const location = upstream.headers.get("location");
      const redirectUrl = location ? isSafePublicHttpsUrl(new URL(location, target).toString()) : null;
      if (!redirectUrl) {
        return NextResponse.json({ ok: false, error: "Blocked unsafe redirect target." }, { status: 400 });
      }
      finalRes = await fetch(redirectUrl.toString(), {
        method: "GET",
        redirect: "error",
        signal: controller.signal,
        cache: "no-store",
      });
    }

    if (!finalRes.ok || !finalRes.body) {
      return NextResponse.json(
        { ok: false, error: `Upstream media returned HTTP ${finalRes.status}. The link may have expired — fetch again.` },
        { status: finalRes.status === 404 ? 404 : 502 },
      );
    }

    const rawCt = (finalRes.headers.get("content-type") || "application/octet-stream").split(";")[0].trim();
    const isImage = rawCt.startsWith("image/");
    const maxBytes = isImage ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
    const declaredLen = Number.parseInt(finalRes.headers.get("content-length") || "0", 10);
    if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
      return NextResponse.json({ ok: false, error: "Requested media file is too large to proxy." }, { status: 413 });
    }

    const defaultExt =
      forcedExt ||
      (rawCt.includes("png")
        ? "png"
        : rawCt.includes("webp")
          ? "webp"
          : isImage
            ? "jpg"
            : rawCt.includes("mpeg")
              ? "mp3"
              : rawCt.includes("mp4") && rawCt.startsWith("audio/")
                ? "m4a"
                : rawCt.includes("webm")
                  ? "webm"
                  : "mp4");

    const filename = attachmentFilename(requestedFilename, defaultExt);
    const contentType = isImage
      ? rawCt
      : defaultExt === "mp3"
        ? "audio/mpeg"
        : defaultExt === "m4a"
          ? "audio/mp4"
          : defaultExt === "mp4"
            ? "video/mp4"
            : rawCt;

    const headers = new Headers({
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    if (declaredLen > 0) headers.set("Content-Length", String(declaredLen));

    return new NextResponse(finalRes.body, { status: 200, headers });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error && error.name === "AbortError"
            ? "Timed out downloading media from upstream."
            : "Could not proxy the requested media file.",
      },
      { status: 502 },
    );
  } finally {
    clearTimeout(timer);
  }
}

async function streamViaYtDlp(canonicalUrl: string, formatId: string, filename: string, ext: string) {
  const parsed = parseVideoUrl(canonicalUrl);
  if (parsed.embedType === "none" || !parsed.canonicalUrl) {
    return NextResponse.json({ ok: false, error: "Invalid media URL." }, { status: 400 });
  }
  const { ytDlpPath } = getExtractorEnv();
  const isAudio = formatId === "bestaudio" || ext === "mp3" || ext === "m4a";
  const heightMatch = formatId.match(/^h(\d{3,4})$/);
  const maxHeight = heightMatch ? Number(heightMatch[1]) : 720;

  const tmpFile = path.join(
    os.tmpdir(),
    `ptc-dl-${Date.now()}-${randomBytes(4).toString("hex")}.${isAudio ? (ext === "mp3" ? "mp3" : "m4a") : "mp4"}`,
  );

  const args = isAudio
    ? [
        "--no-warnings",
        "--no-playlist",
        "-f",
        "bestaudio[ext=m4a]/bestaudio",
        "-o",
        tmpFile,
        parsed.canonicalUrl,
      ]
    : [
        "--no-warnings",
        "--no-playlist",
        "-f",
        `bestvideo[height<=${maxHeight}][ext=mp4]+bestaudio[ext=m4a]/best[height<=${maxHeight}][ext=mp4]/best`,
        "--merge-output-format",
        "mp4",
        "-o",
        tmpFile,
        parsed.canonicalUrl,
      ];

  try {
    await new Promise<void>((resolve, reject) => {
      const child = spawn(ytDlpPath, args, { stdio: ["ignore", "ignore", "pipe"] });
      let stderr = "";
      child.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString("utf8").slice(0, 500);
      });
      child.on("error", reject);
      child.on("close", (code) => {
        if (code === 0) resolve();
        else reject(new Error(stderr.trim() || `yt-dlp exited with code ${code}`));
      });
    });

    const info = await stat(tmpFile);
    if (info.size > MAX_VIDEO_BYTES) {
      await unlink(tmpFile).catch(() => undefined);
      return NextResponse.json({ ok: false, error: "File exceeds max download limit." }, { status: 413 });
    }

    const nodeStream = createReadStream(tmpFile);
    nodeStream.on("close", () => {
      void unlink(tmpFile).catch(() => undefined);
    });
    nodeStream.on("error", () => {
      void unlink(tmpFile).catch(() => undefined);
    });

    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
    const cleanFilename = attachmentFilename(filename, isAudio ? (ext === "mp3" ? "mp3" : "m4a") : "mp4");

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        "Content-Type": isAudio ? (ext === "mp3" ? "audio/mpeg" : "audio/mp4") : "video/mp4",
        "Content-Length": String(info.size),
        "Content-Disposition": `attachment; filename="${cleanFilename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    await unlink(tmpFile).catch(() => undefined);
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error
            ? `yt-dlp stream failed: ${err.message}`
            : "yt-dlp is not available to stream this format.",
      },
      { status: 502 },
    );
  }
}

export async function GET(request: Request) {
  const ip = clientIpFromRequest(request);
  const limit = checkRateLimit(`stream:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Download rate limit reached. Try again shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (token) {
    const verified = verifyStreamToken(token);
    if (!verified) {
      return NextResponse.json(
        { ok: false, error: "Download link expired or invalid. Fetch the video again." },
        { status: 403 },
      );
    }
    if (verified.kind === "ytdlp" && verified.canonicalUrl && verified.formatId) {
      return streamViaYtDlp(verified.canonicalUrl, verified.formatId, verified.filename, verified.ext);
    }
    if (verified.kind === "proxy" && verified.url) {
      const target = isSafePublicHttpsUrl(verified.url);
      if (!target) {
        return NextResponse.json({ ok: false, error: "Invalid upstream media URL." }, { status: 400 });
      }
      return streamViaProxy(target, verified.filename, verified.ext);
    }
    return NextResponse.json({ ok: false, error: "Malformed download token." }, { status: 400 });
  }

  // Fallback for direct thumbnail / allowlisted CDN downloads
  const rawUrl = searchParams.get("url") ?? "";
  const rawName = searchParams.get("filename") ?? "play-to-course-media";
  const target = isAllowedDownloadTarget(rawUrl);
  if (!target) {
    return NextResponse.json(
      { ok: false, error: "This download source is not allowed." },
      { status: 400 },
    );
  }
  return streamViaProxy(target, rawName, "");
}
