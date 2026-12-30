import { spawn } from "node:child_process";
import { NextResponse } from "next/server";
import { YOUTUBE_MEDIA_REFERER, YOUTUBE_MEDIA_UA, isAllowedMediaUrl } from "@/lib/downloader/allowlist";
import { getFfmpegPath } from "@/lib/downloader/binaries";
import { checkRateLimit, getClientKey } from "@/lib/downloader/ratelimit";
import { verifyToken } from "@/lib/downloader/tokens";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };

function contentDisposition(filename: string): string {
  const fallback = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

function fail(status: number, error: string, code?: string) {
  return NextResponse.json({ ok: false, code, error }, { status, headers: NO_STORE });
}

interface MergeRequest {
  videoUrl: string;
  audioUrl: string;
  filename: string;
}

function validate(request: Request): { ok: true; merge: MergeRequest } | { ok: false; response: Response } {
  const limit = checkRateLimit("merge", getClientKey(request), 10, 60_000);
  if (!limit.ok) {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, code: "RATE_LIMITED", error: "Too many HD merge requests. Please wait a moment." },
        { status: 429, headers: { ...NO_STORE, "Retry-After": String(limit.retryAfter) } },
      ),
    };
  }

  const { searchParams } = new URL(request.url);
  const payload = verifyToken(searchParams.get("t"));
  if (!payload || payload.k !== "m") {
    return { ok: false, response: fail(403, "This download link is invalid or has expired. Paste the video link again.", "BAD_TOKEN") };
  }
  if (!isAllowedMediaUrl(payload.v) || !isAllowedMediaUrl(payload.a)) {
    return { ok: false, response: fail(403, "This media host is not allowed.", "HOST_NOT_ALLOWED") };
  }
  const filename = payload.n.replace(/[\\/:*?"<>|]/g, "_").slice(0, 160) || "video.mp4";
  return { ok: true, merge: { videoUrl: payload.v, audioUrl: payload.a, filename } };
}

function ffmpegArgs(merge: MergeRequest): string[] {
  return [
    "-hide_banner",
    "-loglevel",
    "error",
    "-user_agent",
    YOUTUBE_MEDIA_UA,
    "-referer",
    YOUTUBE_MEDIA_REFERER,
    "-i",
    merge.videoUrl,
    "-user_agent",
    YOUTUBE_MEDIA_UA,
    "-referer",
    YOUTUBE_MEDIA_REFERER,
    "-i",
    merge.audioUrl,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c",
    "copy",
    "-movflags",
    "frag_keyframe+empty_moov+default_base_moof",
    "-f",
    "mp4",
    "pipe:1",
  ];
}

export async function HEAD(request: Request) {
  const checked = validate(request);
  if (!checked.ok) {
    return new Response(null, { status: checked.response.status, headers: NO_STORE });
  }
  const ffmpeg = await getFfmpegPath();
  if (!ffmpeg) return new Response(null, { status: 503, headers: NO_STORE });
  return new Response(null, {
    status: 200,
    headers: { ...NO_STORE, "Content-Type": "video/mp4", "X-Merge-Available": "1" },
  });
}

export async function GET(request: Request) {
  const checked = validate(request);
  if (!checked.ok) return checked.response;
  const { merge } = checked;

  const ffmpeg = await getFfmpegPath();
  if (!ffmpeg) {
    return fail(
      503,
      "HD merging is not available on this server right now. Use the direct MP4 option instead.",
      "NO_FFMPEG",
    );
  }

  const child = spawn(ffmpeg, ffmpegArgs(merge), {
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });

  let stderr = "";
  child.stderr.on("data", (chunk: Buffer) => {
    stderr += chunk.toString();
    if (stderr.length > 6000) stderr = stderr.slice(-6000);
  });

  let killed = false;
  const kill = () => {
    if (killed) return;
    killed = true;
    try {
      child.kill("SIGKILL");
    } catch {
      // already gone
    }
  };
  request.signal.addEventListener("abort", kill, { once: true });

  let spawnError: Error | null = null;
  child.on("error", (error) => {
    spawnError = error;
  });

  // Wait until ffmpeg starts producing output (or fails fast) so we can return
  // a clean JSON error instead of a broken download when a link has expired.
  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, 9000);
    child.stdout.once("readable", finish);
    child.once("close", finish);
    child.once("error", finish);
  });

  if (spawnError || (child.exitCode !== null && child.exitCode !== 0)) {
    kill();
    request.signal.removeEventListener("abort", kill);
    const detail = (spawnError as Error | null)?.message ?? stderr.toLowerCase();
    const expired = /403|410|expired|gone|forbidden/.test(detail);
    return fail(
      502,
      expired
        ? "The video links expired before merging finished. Paste the link again and retry."
        : "Could not merge this video right now. Try the direct MP4 option or paste the link again.",
      "MERGE_FAILED",
    );
  }

  if (!child.stdout.readable) {
    // Process exited cleanly but produced nothing useful.
    kill();
    request.signal.removeEventListener("abort", kill);
    return fail(502, "Could not merge this video right now. Try the direct MP4 option.", "MERGE_EMPTY");
  }

  // Manual bridge from ffmpeg stdout to a web ReadableStream. Readable.toWeb
  // can call controller.close() after the client already cancelled, which
  // surfaces as an uncaught "Controller is already closed" on abort — so every
  // controller call here is guarded and cancel() also stops ffmpeg.
  let controllerRef: ReadableStreamDefaultController<Uint8Array> | null = null;
  let streamDone = false;

  const detach = () => {
    child.stdout.removeListener("data", onData);
    child.stdout.removeListener("end", onEnd);
    child.stdout.removeListener("close", onEnd);
    child.stdout.removeListener("error", onError);
    request.signal.removeEventListener("abort", onAbort);
  };
  const stopStream = () => {
    if (streamDone) return;
    streamDone = true;
    detach();
    kill();
    try {
      child.stdout.destroy();
    } catch {
      // already destroyed
    }
  };
  const onData = (chunk: Buffer) => {
    if (streamDone || !controllerRef) return;
    try {
      controllerRef.enqueue(new Uint8Array(chunk));
      // Respect backpressure: pause ffmpeg's stdout until the consumer pulls.
      if ((controllerRef.desiredSize ?? 1) <= 0) child.stdout.pause();
    } catch {
      stopStream();
    }
  };
  const onEnd = () => {
    if (streamDone) return;
    streamDone = true;
    detach();
    try {
      controllerRef?.close();
    } catch {
      // consumer already cancelled
    }
  };
  const onError = () => {
    if (streamDone) return;
    streamDone = true;
    detach();
    kill();
    try {
      controllerRef?.error(new Error("Merge stream failed."));
    } catch {
      // consumer already cancelled
    }
  };
  const onAbort = () => {
    stopStream();
  };

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controllerRef = controller;
      if (request.signal.aborted) {
        stopStream();
        return;
      }
      child.stdout.on("data", onData);
      child.stdout.once("end", onEnd);
      child.stdout.once("close", onEnd);
      child.stdout.once("error", onError);
      request.signal.addEventListener("abort", onAbort, { once: true });
    },
    pull() {
      if (!streamDone) child.stdout.resume();
    },
    cancel() {
      stopStream();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "video/mp4",
      "Content-Disposition": contentDisposition(merge.filename),
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Accel-Buffering": "no",
    },
  });
}
