import { isAllowedMediaUrl } from "@/lib/downloader/allowlist";
import { getFfmpegPath } from "@/lib/downloader/binaries";
import { DownloaderError } from "@/lib/downloader/errors";
import { safeMediaFetch } from "@/lib/downloader/http";
import { signToken } from "@/lib/downloader/tokens";
import type { DownloadFormat, ResolveResult, ThumbnailOption } from "@/lib/downloader/types";
import { parseVideoUrl } from "@/lib/embedParser";
import { safeFileName } from "@/lib/format";

const YT_UA =
  "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12; en_US; Quest 3 Build/SQ3A.220605.009.A1) gzip";
const YT_CLIENT_VERSION = "1.60.19";
const YT_REFERER = "https://www.youtube.com/";

interface InnerTubeFormat {
  itag: number;
  url?: string;
  mimeType?: string;
  bitrate?: number;
  width?: number;
  height?: number;
  contentLength?: string;
  qualityLabel?: string;
  audioQuality?: string;
  audioCodec?: string;
  fps?: number;
}

interface InnerTubeResponse {
  playabilityStatus?: { status?: string; reason?: string };
  videoDetails?: {
    title?: string;
    author?: string;
    lengthSeconds?: string;
    isLiveContent?: boolean;
    thumbnail?: { thumbnails?: { url?: string; width?: number; height?: number }[] };
  };
  streamingData?: {
    formats?: InnerTubeFormat[];
    adaptiveFormats?: InnerTubeFormat[];
  };
}

async function fetchPlayer(videoId: string): Promise<InnerTubeResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": YT_UA,
        "X-YouTube-Client-Name": "28",
        "X-YouTube-Client-Version": YT_CLIENT_VERSION,
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: "ANDROID_VR",
            clientVersion: YT_CLIENT_VERSION,
            androidSdkVersion: 32,
            deviceMake: "Oculus",
            deviceModel: "Quest 3",
            osName: "Android",
            osVersion: "12",
            hl: "en",
            gl: "US",
            userAgent: YT_UA,
          },
        },
        videoId,
        contentCheckOk: true,
        racyCheckOk: true,
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new DownloaderError("YouTube did not respond properly. Try again in a moment.", {
        code: "YT_HTTP_ERROR",
        status: 502,
      });
    }
    return (await res.json()) as InnerTubeResponse;
  } catch (error) {
    if (error instanceof DownloaderError) throw error;
    throw new DownloaderError("Could not reach YouTube. Check the link or try again.", {
      code: "YT_UNREACHABLE",
      status: 502,
    });
  } finally {
    clearTimeout(timer);
  }
}

function toBytes(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return Math.round(value);
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  return null;
}

function approxFromBitrate(bitrate: number | undefined, durationSeconds: number): number | null {
  if (!bitrate || !durationSeconds) return null;
  return Math.round((bitrate * durationSeconds) / 8);
}

async function imageExists(url: string): Promise<boolean> {
  try {
    const { response, clearTimeout } = await safeMediaFetch(url, {
      method: "HEAD",
      headers: { "User-Agent": "Mozilla/5.0", Referer: YT_REFERER },
      headerTimeoutMs: 3500,
    });
    clearTimeout();
    const type = response.headers.get("content-type") ?? "";
    try {
      await response.body?.cancel();
    } catch {
      // ignore
    }
    return response.ok && type.startsWith("image/");
  } catch {
    return false;
  }
}

/** Pure-JS YouTube resolver (InnerTube ANDROID_VR client). Works without any native binaries. */
export async function resolveYouTube(videoId: string): Promise<ResolveResult> {
  const [player, ffmpeg] = await Promise.all([fetchPlayer(videoId), getFfmpegPath()]);

  const status = player.playabilityStatus?.status;
  if (status !== "OK") {
    const reason = player.playabilityStatus?.reason ?? "";
    if (status === "LIVE_STREAM") {
      throw new DownloaderError("Live streams cannot be downloaded.", { code: "YT_LIVE", status: 422 });
    }
    if (status === "LOGIN_REQUIRED") {
      throw new DownloaderError("YouTube requires sign-in for this video (age-restricted or private).", {
        code: "YT_LOGIN_REQUIRED",
        status: 422,
      });
    }
    throw new DownloaderError(
      reason
        ? `YouTube says this video is not available: ${reason}`
        : "This YouTube video is unavailable, private or region-locked.",
      { code: "YT_UNAVAILABLE", status: 404 },
    );
  }

  const details = player.videoDetails ?? {};
  const streaming = player.streamingData ?? {};
  const title = (details.title ?? "YouTube video").trim().slice(0, 140) || "YouTube video";
  const author = details.author?.trim() || null;
  const lengthRaw = Number(details.lengthSeconds ?? 0);
  const durationSeconds = Number.isFinite(lengthRaw) && lengthRaw > 0 ? Math.round(lengthRaw) : null;
  const baseName = safeFileName(title).slice(0, 60) || "youtube-video";

  const formats: DownloadFormat[] = [];

  // 1) Progressive (video + audio in one MP4, e.g. itag 18 = 360p) — works everywhere.
  const muxed = (streaming.formats ?? [])
    .filter((f) => {
      const mime = f.mimeType ?? "";
      if (!f.url || !isAllowedMediaUrl(f.url)) return false;
      if (!mime.startsWith("video/mp4")) return false;
      return Boolean(f.audioQuality || (f.audioCodec && f.audioCodec !== "none")) || mime.includes("mp4a");
    })
    .sort((a, b) => (b.height ?? 0) - (a.height ?? 0));

  const seenMuxed = new Set<number>();
  for (const f of muxed) {
    const height = f.height ?? 0;
    if (height && seenMuxed.has(height)) continue;
    if (height) seenMuxed.add(height);
    const label = f.qualityLabel || (height ? `${height}p` : f.itag === 18 ? "360p" : "MP4");
    const token = signToken({ k: "f", u: f.url as string, n: `${baseName}-${label}.mp4`, e: 0, h: "yt" });
    formats.push({
      id: `muxed-${f.itag}`,
      label: `${label} MP4`,
      quality: label,
      ext: "mp4",
      kind: "file",
      sizeBytes: toBytes(f.contentLength) ?? approxFromBitrate(f.bitrate, durationSeconds ?? 0),
      downloadUrl: `/api/tools/file?t=${encodeURIComponent(token)}`,
      note: "Video + audio · instant download",
    });
  }

  // 2) Adaptive H.264 video + AAC audio merged on the fly with ffmpeg (720p / 1080p).
  const audioCandidates = (streaming.adaptiveFormats ?? [])
    .filter((f) => {
      const mime = f.mimeType ?? "";
      return Boolean(f.url) && isAllowedMediaUrl(f.url) && mime.startsWith("audio/mp4");
    })
    .sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0));
  const bestAudio = audioCandidates[0] ?? null;

  const videoCandidates = (streaming.adaptiveFormats ?? [])
    .filter((f) => {
      const mime = f.mimeType ?? "";
      if (!f.url || !isAllowedMediaUrl(f.url)) return false;
      if (!mime.startsWith("video/mp4") || !mime.includes("avc1")) return false;
      const height = f.height ?? 0;
      return height > 360 && height <= 1080;
    })
    .sort((a, b) => (b.height ?? 0) - (a.height ?? 0) || (b.bitrate ?? 0) - (a.bitrate ?? 0));

  const mergeFormats: DownloadFormat[] = [];
  if (ffmpeg && bestAudio) {
    const seenHeights = new Set<number>();
    for (const v of videoCandidates) {
      const height = v.height ?? 0;
      if (!height || seenHeights.has(height)) continue;
      seenHeights.add(height);
      const token = signToken({
        k: "m",
        v: v.url as string,
        a: bestAudio.url as string,
        n: `${baseName}-${height}p.mp4`,
        e: 0,
      });
      const vSize = toBytes(v.contentLength) ?? approxFromBitrate(v.bitrate, durationSeconds ?? 0);
      const aSize = toBytes(bestAudio.contentLength) ?? approxFromBitrate(bestAudio.bitrate, durationSeconds ?? 0);
      mergeFormats.push({
        id: `merge-${height}`,
        label: `${height}p HD MP4`,
        quality: `${height}p`,
        ext: "mp4",
        kind: "merge",
        sizeBytes: vSize && aSize ? vSize + aSize : null,
        downloadUrl: `/api/tools/merge?t=${encodeURIComponent(token)}`,
        note: "720p+ video + audio merged on the fly",
      });
    }
  }

  const heightOf = (label: string) => Number.parseInt(/(\d{3,4})p/.exec(label)?.[1] ?? "0", 10);
  const combined = [...formats, ...mergeFormats].sort((a, b) => heightOf(b.label) - heightOf(a.label));

  if (combined.length === 0) {
    throw new DownloaderError(
      ffmpeg
        ? "No downloadable MP4 stream was found for this video."
        : "This video has no ready-made 360p MP4, and HD merging needs ffmpeg on the server.",
      { code: "NO_FORMATS", status: 422 },
    );
  }

  // Thumbnails: check for a true HD 1280x720 source, then standard sizes.
  const thumbBase = `https://i.ytimg.com/vi/${videoId}`;
  const [hasMaxRes, hasHq720] = await Promise.all([
    imageExists(`${thumbBase}/maxresdefault.jpg`),
    imageExists(`${thumbBase}/hq720.jpg`),
  ]);

  const thumbDefs: { url: string; width: number; height: number; label: string; suffix: string }[] = [];
  if (hasMaxRes) {
    thumbDefs.push({ url: `${thumbBase}/maxresdefault.jpg`, width: 1280, height: 720, label: "HD · 1280×720", suffix: "hd" });
  } else if (hasHq720) {
    thumbDefs.push({ url: `${thumbBase}/hq720.jpg`, width: 1280, height: 720, label: "HD · 1280×720", suffix: "hd" });
  }
  thumbDefs.push(
    { url: `${thumbBase}/sddefault.jpg`, width: 640, height: 480, label: "SD · 640×480", suffix: "sd" },
    { url: `${thumbBase}/hqdefault.jpg`, width: 480, height: 360, label: "HQ · 480×360", suffix: "hq" },
    { url: `${thumbBase}/mqdefault.jpg`, width: 320, height: 180, label: "MQ · 320×180", suffix: "mq" },
  );

  const thumbnails: ThumbnailOption[] = thumbDefs.map((t) => {
    const token = signToken({ k: "t", u: t.url, n: `${baseName}-thumbnail-${t.suffix}.jpg`, e: 0, h: "yt" });
    return {
      id: `thumb-${t.suffix}`,
      label: t.label,
      width: t.width,
      height: t.height,
      ext: "jpg",
      previewUrl: `/api/tools/file?t=${encodeURIComponent(token)}&inline=1`,
      downloadUrl: `/api/tools/file?t=${encodeURIComponent(token)}`,
    };
  });

  const notices: string[] = [];
  if (!ffmpeg) {
    notices.push(
      "HD 720p / 1080p downloads need ffmpeg on the server. The 360p MP4 above works everywhere with no extra setup.",
    );
  } else if (mergeFormats.length === 0) {
    notices.push("This video has no higher-resolution MP4 stream, so only the formats listed above are available.");
  }

  const parsed = parseVideoUrl(`https://www.youtube.com/watch?v=${videoId}`);

  return {
    ok: true,
    platform: "youtube",
    source: "youtube",
    id: videoId,
    title,
    author,
    durationSeconds,
    sourceUrl: parsed.canonicalUrl ?? `https://www.youtube.com/watch?v=${videoId}`,
    thumbnailUrl: thumbnails[0]?.previewUrl ?? null,
    thumbnails,
    formats: combined,
    notices,
    engine: "innertube",
  };
}
