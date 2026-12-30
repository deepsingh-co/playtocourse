import { execFile } from "node:child_process";
import { isAllowedMediaUrl } from "@/lib/downloader/allowlist";
import { getFfmpegPath, getYtDlpCommand, getYtDlpCookiesFile } from "@/lib/downloader/binaries";
import { DownloaderError } from "@/lib/downloader/errors";
import { signToken } from "@/lib/downloader/tokens";
import type { DownloadFormat, ResolveResult, ThumbnailOption } from "@/lib/downloader/types";
import { parseVideoUrl } from "@/lib/embedParser";
import { safeFileName } from "@/lib/format";

interface YtDlpFormat {
  format_id?: string;
  url?: string;
  ext?: string;
  protocol?: string;
  vcodec?: string;
  acodec?: string;
  height?: number | null;
  width?: number | null;
  fps?: number | null;
  filesize?: number | null;
  filesize_approx?: number | null;
  tbr?: number | null;
  abr?: number | null;
  format_note?: string;
}

interface YtDlpThumbnail {
  url?: string;
  width?: number;
  height?: number;
  preference?: number;
  id?: string;
}

interface YtDlpInfo {
  _type?: string;
  entries?: YtDlpInfo[];
  title?: string;
  description?: string;
  uploader?: string;
  channel?: string;
  uploader_id?: string;
  owner?: { username?: string; channel?: string };
  duration?: number | null;
  thumbnail?: string | null;
  thumbnails?: YtDlpThumbnail[];
  formats?: YtDlpFormat[];
  webpage_url?: string;
}

interface ExecError extends Error {
  stderr?: string;
  stdout?: string;
  killed?: boolean;
  signal?: string;
}

function runYtDlp(url: string, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    void (async () => {
      const cmd = await getYtDlpCommand();
      if (!cmd) {
        reject(new DownloaderError("Instagram downloads need yt-dlp on this server.", { code: "NO_YTDLP", status: 503 }));
        return;
      }
      const args = [
        ...cmd.slice(1),
        "--no-warnings",
        "--skip-download",
        "--dump-single-json",
        "--no-progress",
        "--socket-timeout",
        "15",
        "--retries",
        "1",
      ];
      const cookies = getYtDlpCookiesFile();
      if (cookies) args.push("--cookies", cookies);
      args.push("--", url);

      try {
        const child = execFile(
          cmd[0],
          args,
          { timeout: timeoutMs, windowsHide: true, maxBuffer: 48 * 1024 * 1024 },
          (error, stdout, stderr) => {
            if (error) {
              const execError = error as ExecError;
              execError.stderr = stderr;
              execError.stdout = stdout;
              reject(execError);
              return;
            }
            resolve(stdout);
          },
        );
        child.on("error", (err) => reject(err));
      } catch (error) {
        reject(error);
      }
    })();
  });
}

function pickEntry(data: YtDlpInfo): YtDlpInfo | null {
  if (!data) return null;
  if (Array.isArray(data.entries) && data.entries.length > 0) {
    const flat: YtDlpInfo[] = [];
    for (const entry of data.entries) {
      if (!entry) continue;
      if (Array.isArray(entry.entries) && entry.entries.length > 0) flat.push(...entry.entries);
      else flat.push(entry);
    }
    const withVideo = flat.find((entry) =>
      (entry.formats ?? []).some((f) => Boolean(f.url) && f.vcodec !== "none" && f.ext === "mp4"),
    );
    return withVideo ?? flat[0] ?? null;
  }
  return data;
}

function approxBytes(f: YtDlpFormat): number | null {
  if (typeof f.filesize === "number" && f.filesize > 0) return f.filesize;
  if (typeof f.filesize_approx === "number" && f.filesize_approx > 0) return f.filesize_approx;
  return null;
}

function isDirectMp4(f: YtDlpFormat): boolean {
  if (!f.url || !isAllowedMediaUrl(f.url)) return false;
  if (f.ext !== "mp4") return false;
  const protocol = (f.protocol ?? "").toLowerCase();
  if (protocol && !protocol.startsWith("https")) return false;
  return true;
}

function friendlyYtDlpError(error: unknown, platform: "youtube" | "instagram"): DownloaderError {
  const execError = error as ExecError;
  const stderr = `${execError?.stderr ?? ""} ${execError?.message ?? ""}`.toLowerCase();

  if (error instanceof DownloaderError) return error;
  if (execError?.killed || execError?.signal === "SIGTERM" || /timed?\s?out/i.test(stderr)) {
    return new DownloaderError("The platform took too long to respond. Try again in a moment.", {
      code: "TIMEOUT",
      status: 504,
    });
  }
  if (/login|cookies|empty media response|rate.?limit|checkpoint|challenge|401|403/.test(stderr)) {
    return new DownloaderError(
      platform === "instagram"
        ? "Instagram did not return this video to our server. Public reels usually work with a server-side cookies file."
        : "YouTube asked for sign-in to view this video, so it cannot be downloaded here.",
      {
        code: platform === "instagram" ? "IG_NEEDS_COOKIES" : "YT_RESTRICTED",
        hint:
          platform === "instagram"
            ? "The server owner can export Instagram cookies to a file and set YTDLP_COOKIES_FILE in the environment."
            : undefined,
        status: 422,
      },
    );
  }
  if (/private|not available|unavailable|removed|does not exist|no video/i.test(stderr)) {
    return new DownloaderError("This post is private, removed, or has no downloadable video.", {
      code: "UNAVAILABLE",
      status: 404,
    });
  }
  return new DownloaderError("Could not read this video from the platform. Make sure the link is public and try again.", {
    code: "RESOLVE_FAILED",
    status: 422,
  });
}

/**
 * Generic resolver backed by yt-dlp (used for Instagram and as a YouTube
 * fallback). Only the canonical URL produced by parseVideoUrl() is passed in.
 */
export async function resolveWithYtDlp(
  canonicalUrl: string,
  platform: "youtube" | "instagram",
  timeoutMs = 35_000,
): Promise<ResolveResult> {
  let raw: string;
  try {
    raw = await runYtDlp(canonicalUrl, timeoutMs);
  } catch (error) {
    throw friendlyYtDlpError(error, platform);
  }

  let data: YtDlpInfo;
  try {
    data = JSON.parse(raw) as YtDlpInfo;
  } catch {
    throw new DownloaderError("Could not parse the video information.", { code: "RESOLVE_FAILED" });
  }

  const entry = pickEntry(data);
  if (!entry) throw new DownloaderError("No downloadable video was found at this link.", { code: "UNAVAILABLE", status: 404 });

  const ffmpeg = await getFfmpegPath();
  const title = (entry.title || data.title || "video").toString().trim().slice(0, 140) || "video";
  const author = entry.uploader || entry.channel || entry.owner?.username || entry.owner?.channel || entry.uploader_id || null;
  const durationSeconds =
    typeof entry.duration === "number" && entry.duration > 0 ? Math.round(entry.duration) : null;
  const baseName = safeFileName(title).slice(0, 60) || "video";

  const allFormats = (entry.formats ?? []).filter(Boolean);
  const direct = allFormats.filter(isDirectMp4);
  const progressive = direct.filter(
    (f) =>
      (f.vcodec ?? "none") !== "none" &&
      (f.acodec ?? "none") !== "none" &&
      Boolean(f.height || f.width),
  );
  const videoOnly = direct.filter((f) => (f.vcodec ?? "none") !== "none" && (f.acodec ?? "none") === "none" && Boolean(f.height));
  const audioOnly = direct.filter(
    (f) => (f.acodec ?? "none") !== "none" && (f.vcodec ?? "none") === "none" && (f.ext === "mp4"),
  );

  const formats: DownloadFormat[] = [];
  const seenProgressive = new Set<string>();

  for (const f of progressive.sort((a, b) => (b.height ?? 0) - (a.height ?? 0) || (b.tbr ?? 0) - (a.tbr ?? 0))) {
    const height = f.height ?? 0;
    const key = `${height}`;
    if (seenProgressive.has(key)) continue;
    seenProgressive.add(key);
    const token = signToken({ k: "f", u: f.url as string, n: `${baseName}-${height ? `${height}p` : "video"}.mp4`, e: 0, h: platform === "instagram" ? "ig" : "yt" });
    formats.push({
      id: `file-${f.format_id ?? height}`,
      label: height ? `${height}p MP4` : "MP4 video",
      quality: height ? `${height}p` : "Original",
      ext: "mp4",
      kind: "file",
      sizeBytes: approxBytes(f),
      downloadUrl: `/api/tools/file?t=${encodeURIComponent(token)}`,
      note: "Video + audio",
    });
  }

  const bestProgressiveHeight = Math.max(0, ...progressive.map((f) => f.height ?? 0));

  if (ffmpeg && audioOnly.length > 0 && videoOnly.length > 0) {
    const audio = [...audioOnly].sort((a, b) => (b.abr ?? b.tbr ?? 0) - (a.abr ?? a.tbr ?? 0))[0];
    const seenHeights = new Set<number>();
    const candidates = [...videoOnly]
      .filter((f) => (f.height ?? 0) > Math.max(360, bestProgressiveHeight) && (f.height ?? 0) <= 1440)
      .sort((a, b) => (b.height ?? 0) - (a.height ?? 0) || (b.tbr ?? 0) - (a.tbr ?? 0));
    for (const v of candidates) {
      const height = v.height ?? 0;
      if (!height || seenHeights.has(height)) continue;
      seenHeights.add(height);
      const token = signToken({
        k: "m",
        v: v.url as string,
        a: audio.url as string,
        n: `${baseName}-${height}p.mp4`,
        e: 0,
      });
      const vSize = approxBytes(v);
      const aSize = approxBytes(audio);
      formats.push({
        id: `merge-${height}`,
        label: `${height}p HD MP4`,
        quality: `${height}p`,
        ext: "mp4",
        kind: "merge",
        sizeBytes: vSize && aSize ? vSize + aSize : null,
        downloadUrl: `/api/tools/merge?t=${encodeURIComponent(token)}`,
        note: "Merged on the fly",
      });
    }
  }

  // Highest quality first.
  const heightOf = (label: string) => Number.parseInt(/(\d{3,4})p/.exec(label)?.[1] ?? "0", 10);
  formats.sort((a, b) => heightOf(b.label) - heightOf(a.label));

  if (formats.length === 0) {
    throw new DownloaderError("This post has no direct MP4 stream that can be downloaded. Try another public video link.", {
      code: "NO_FORMATS",
      status: 422,
    });
  }

  // Thumbnails
  const thumbMap = new Map<string, { url: string; width: number; height: number }>();
  const considerThumb = (url: string | null | undefined, width = 0, height = 0) => {
    if (!url || !isAllowedMediaUrl(url)) return;
    const existing = thumbMap.get(url);
    if (!existing || width * height > existing.width * existing.height) {
      thumbMap.set(url, { url, width, height });
    }
  };
  if (entry.thumbnail) considerThumb(entry.thumbnail);
  if (Array.isArray(entry.thumbnails)) {
    for (const t of entry.thumbnails) considerThumb(t?.url, t?.width ?? 0, t?.height ?? 0);
  }

  const thumbs = [...thumbMap.values()]
    .sort((a, b) => b.width * b.height - a.width * a.height)
    .slice(0, 3);

  const thumbnails: ThumbnailOption[] = thumbs.map((t, index) => {
    let ext = "jpg";
    try {
      const pathname = new URL(t.url).pathname.toLowerCase();
      if (pathname.endsWith(".png")) ext = "png";
      else if (pathname.endsWith(".webp")) ext = "webp";
    } catch {
      ext = "jpg";
    }
    const token = signToken({
      k: "t",
      u: t.url,
      n: `${baseName}-thumbnail${index === 0 ? "" : `-${index + 1}`}.${ext}`,
      e: 0,
      h: platform === "instagram" ? "ig" : "yt",
    });
    const label = t.width && t.height ? `${t.width}×${t.height}` : index === 0 ? "Original" : `Option ${index + 1}`;
    return {
      id: `thumb-${index}`,
      label,
      width: t.width,
      height: t.height || null,
      ext,
      previewUrl: `/api/tools/file?t=${encodeURIComponent(token)}&inline=1`,
      downloadUrl: `/api/tools/file?t=${encodeURIComponent(token)}`,
    };
  });

  const notices: string[] = [];
  if (!ffmpeg && videoOnly.length > 0) {
    notices.push("HD merge formats are unavailable on this server right now, so only direct MP4 formats are listed.");
  }
  if (platform === "instagram") {
    notices.push("Instagram media links expire after a short time. If a download stops working, paste the link again.");
  }

  const parsed = parseVideoUrl(canonicalUrl);
  const platformKey = parsed.embedType === "youtube" ? "youtube" : "instagram";

  return {
    ok: true,
    platform: platform === "instagram" ? "insta" : "youtube",
    source: platformKey,
    id: parsed.providerId ?? "",
    title,
    author,
    durationSeconds,
    sourceUrl: parsed.canonicalUrl ?? canonicalUrl,
    thumbnailUrl: thumbnails[0]?.previewUrl ?? null,
    thumbnails,
    formats,
    notices,
    engine: "yt-dlp",
  };
}
