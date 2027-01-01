import { execFile } from "node:child_process";
import crypto from "node:crypto";
import { promisify } from "node:util";
import { getExtractorEnv } from "@/lib/config";
import { parseVideoUrl } from "@/lib/embedParser";
import { safeFileName } from "@/lib/format";
import { decodeHtmlEntities } from "@/lib/profileFetcher";

const execFileAsync = promisify(execFile);

export type DownloaderPlatform = "youtube" | "instagram";

export interface ThumbnailOption {
  label: string;
  url: string;
  quality: string;
  width?: number;
  height?: number;
}

export interface VideoFormatOption {
  label: string;
  quality: string;
  ext: string;
  filesize: number | null;
  sizeBytes?: number;
  formatId?: string;
  downloadUrl: string;
  url: string;
  streamUrl: string;
  hasAudio?: boolean;
  isAudioOnly?: boolean;
}

export interface ExtractedMediaResult {
  ok: true;
  platform: DownloaderPlatform;
  id: string;
  canonicalUrl: string;
  title: string;
  author: string | null;
  description: string;
  tags: string[];
  hashtags: string[];
  isShort: boolean;
  duration: number | null;
  durationSeconds: number | null;
  thumbnail: string | null;
  thumbnailUrl: string | null;
  thumbnails: ThumbnailOption[];
  formats: VideoFormatOption[];
  extractorUsed: "extractor-api" | "yt-dlp" | "cobalt" | "rapidapi" | "public-meta";
  backendConfigured: boolean;
  notice: string | null;
}

export interface ExtractedMediaError {
  ok: false;
  error: string;
  status: number;
}

export type ExtractOutcome = ExtractedMediaResult | ExtractedMediaError;

export interface StreamTokenPayload {
  kind: "proxy" | "ytdlp";
  url?: string;
  canonicalUrl?: string;
  formatId?: string;
  ext: string;
  filename: string;
  exp: number;
}

const FETCH_TIMEOUT_MS = 14_000;
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const BASE_ALLOWED_MEDIA_SUFFIXES = [
  ".ytimg.com",
  ".ggpht.com",
  ".googlevideo.com",
  ".cdninstagram.com",
  ".fbcdn.net",
  ".googleusercontent.com",
];

/* ------------------------------ RATE LIMITER ------------------------------ */

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs = 60_000,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  if (rateBuckets.size > 5_000) {
    for (const [k, v] of rateBuckets) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }
  if (bucket.count >= maxRequests) {
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
}

export function clientIpFromRequest(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "local";
}

/* ----------------------------- URL SAFETY --------------------------------- */

function isPrivateOrLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  // Reject raw private/link-local IPv4 ranges
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

export function isSafePublicHttpsUrl(rawUrl: string): URL | null {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (isPrivateOrLocalHost(url.hostname)) return null;
  return url;
}

export function isAllowedDownloadTarget(rawUrl: string): URL | null {
  const url = isSafePublicHttpsUrl(rawUrl);
  if (!url) return null;
  const host = url.hostname.toLowerCase();

  const suffixAllowed = BASE_ALLOWED_MEDIA_SUFFIXES.some(
    (suffix) => host === suffix.slice(1) || host.endsWith(suffix),
  );
  if (suffixAllowed) return url;

  const env = getExtractorEnv();
  const extraHosts = [env.extractorApiUrl, env.cobaltApiUrl]
    .filter(Boolean)
    .map((raw) => {
      try {
        return new URL(raw).hostname.toLowerCase();
      } catch {
        return "";
      }
    })
    .filter(Boolean);

  if (extraHosts.includes(host)) return url;
  return null;
}

/* ----------------------------- SIGNED TOKENS ------------------------------ */

export function signStreamToken(payload: Omit<StreamTokenPayload, "exp">, ttlSeconds = 1800): string {
  const full: StreamTokenPayload = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  const { signingSecret } = getExtractorEnv();
  const sig = crypto.createHmac("sha256", signingSecret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyStreamToken(token: string): StreamTokenPayload | null {
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const { signingSecret } = getExtractorEnv();
  const expected = crypto.createHmac("sha256", signingSecret).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as StreamTokenPayload;
    if (!parsed || typeof parsed.exp !== "number" || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (parsed.kind !== "proxy" && parsed.kind !== "ytdlp") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildStreamUrl(payload: Omit<StreamTokenPayload, "exp">): string {
  const token = signStreamToken(payload);
  return `/api/downloader/stream?token=${encodeURIComponent(token)}`;
}

/* ------------------------------- HELPERS ---------------------------------- */

export function extractHashtags(text: string): string[] {
  const matches = text.match(/#([A-Za-z0-9_\u0900-\u097F]{2,50})/g) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const tag of matches) {
    const clean = tag.toLowerCase();
    if (!seen.has(clean)) {
      seen.add(clean);
      out.push(tag);
    }
  }
  return out.slice(0, 60);
}

function uniqueStrings(items: string[], max = 60): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out.slice(0, max);
}

function sanitizeDownloadFilename(title: string, fallback: string, ext: string): string {
  const cleanExt = ext.replace(/[^a-z0-9]/gi, "").toLowerCase() || "mp4";
  const base = safeFileName(title || fallback).slice(0, 72) || fallback;
  return base.endsWith(`.${cleanExt}`) ? base : `${base}.${cleanExt}`;
}

function makeFormatOption(input: {
  label: string;
  quality: string;
  ext: string;
  filesize?: number | null;
  formatId?: string;
  url?: string;
  canonicalUrl?: string;
  title: string;
  fallbackId: string;
  hasAudio?: boolean;
  isAudioOnly?: boolean;
  useYtDlpStream?: boolean;
}): VideoFormatOption {
  const ext = (input.ext || "mp4").toLowerCase().replace(/^\./, "");
  const filename = sanitizeDownloadFilename(input.title, input.fallbackId, ext);
  const filesize = typeof input.filesize === "number" && Number.isFinite(input.filesize) && input.filesize > 0
    ? Math.round(input.filesize)
    : null;

  const streamUrl =
    input.useYtDlpStream && input.canonicalUrl && input.formatId
      ? buildStreamUrl({
          kind: "ytdlp",
          canonicalUrl: input.canonicalUrl,
          formatId: input.formatId,
          ext,
          filename,
        })
      : buildStreamUrl({
          kind: "proxy",
          url: input.url ?? "",
          ext,
          filename,
        });

  return {
    label: input.label,
    quality: input.quality,
    ext,
    filesize,
    sizeBytes: filesize ?? undefined,
    formatId: input.formatId,
    downloadUrl: streamUrl,
    url: input.url ?? streamUrl,
    streamUrl,
    hasAudio: input.hasAudio ?? true,
    isAudioOnly: Boolean(input.isAudioOnly),
  };
}

function extractMeta(html: string, key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["'][^>]*>`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`, "i"),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) {
      const value = decodeHtmlEntities(m[1]).trim();
      if (value) return value;
    }
  }
  return null;
}

function extractPlayerResponseJson(html: string): Record<string, unknown> | null {
  const marker = "ytInitialPlayerResponse = ";
  const start = html.indexOf(marker);
  if (start < 0) return null;
  const fromBrace = html.indexOf("{", start + marker.length);
  if (fromBrace < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = fromBrace; i < html.length; i += 1) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(fromBrace, i + 1)) as Record<string, unknown>;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal, cache: "no-store" });
  } finally {
    clearTimeout(timer);
  }
}

async function probeUrlExists(url: string): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(url, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}

function missingBackendNotice(): string {
  return "No video stream extractor is configured on this server yet. Set EXTRACTOR_API_URL (recommended yt-dlp microservice), COBALT_API_URL, or RAPIDAPI_KEY + RAPIDAPI_HOST in your deployment environment variables — or install yt-dlp on the host container — to enable real MP4/MP3 downloads.";
}

function hasAnyRemoteBackend(platform?: DownloaderPlatform): boolean {
  const env = getExtractorEnv();
  if (env.extractorApiUrl || env.cobaltApiUrl) return true;
  if (!env.rapidApiKey || !env.rapidApiHost) return false;
  // The Instagram RapidAPI host only exposes Instagram /fetch (its YouTube endpoint returns metadata, not streams).
  if (platform === "youtube" && /instagram-downloader/i.test(env.rapidApiHost)) return false;
  return true;
}

/* -------------------------- 1. CUSTOM EXTRACTOR API ----------------------- */

async function tryCustomExtractorApi(
  canonicalUrl: string,
  platform: DownloaderPlatform,
  id: string,
  isShort: boolean,
): Promise<ExtractedMediaResult | null> {
  const { extractorApiUrl, extractorApiKey } = getExtractorEnv();
  if (!extractorApiUrl) return null;

  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (extractorApiKey) headers.Authorization = `Bearer ${extractorApiKey}`;
    const res = await fetchWithTimeout(`${extractorApiUrl}/extract`, {
      method: "POST",
      headers,
      body: JSON.stringify({ url: canonicalUrl, platform }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<{
      title: string;
      author: string;
      description: string;
      tags: string[];
      hashtags: string[];
      thumbnail_url: string;
      thumbnailUrl: string;
      thumbnail: string;
      duration: number;
      durationSeconds: number;
      is_short: boolean;
      thumbnails: ThumbnailOption[];
      formats: {
        label?: string;
        quality?: string;
        ext?: string;
        filesize?: number;
        sizeBytes?: number;
        url?: string;
        downloadUrl?: string;
        formatId?: string;
        hasAudio?: boolean;
        isAudioOnly?: boolean;
      }[];
    }>;

    const title = (data.title || (platform === "youtube" ? `YouTube Video (${id})` : `Instagram Reel (${id})`)).trim();
    const description = typeof data.description === "string" ? data.description : "";
    const duration =
      typeof (data.durationSeconds ?? data.duration) === "number"
        ? (data.durationSeconds ?? data.duration ?? null)
        : null;

    const formats: VideoFormatOption[] = [];
    if (Array.isArray(data.formats)) {
      for (const f of data.formats) {
        const directUrl = f.downloadUrl || f.url || "";
        if (!directUrl || !isSafePublicHttpsUrl(directUrl)) continue;
        const ext = (f.ext || "mp4").toLowerCase();
        const quality = f.quality || (f.isAudioOnly ? "Audio" : "HD");
        const isAudio = Boolean(f.isAudioOnly || ext === "mp3" || ext === "m4a");
        formats.push(
          makeFormatOption({
            label: f.label || (isAudio ? `Audio (${ext.toUpperCase()})` : `${quality} ${ext.toUpperCase()}`),
            quality,
            ext,
            filesize: f.filesize ?? f.sizeBytes ?? null,
            formatId: f.formatId,
            url: directUrl,
            title,
            fallbackId: `${platform}-${id}`,
            hasAudio: f.hasAudio ?? true,
            isAudioOnly: isAudio,
          }),
        );
      }
    }

    const rawThumb = data.thumbnail || data.thumbnailUrl || data.thumbnail_url || null;
    const safeThumb = rawThumb && isSafePublicHttpsUrl(rawThumb) ? rawThumb : null;

    return {
      ok: true,
      platform,
      id,
      canonicalUrl,
      title,
      author: data.author ?? null,
      description,
      tags: uniqueStrings(Array.isArray(data.tags) ? data.tags : []),
      hashtags: uniqueStrings([...(Array.isArray(data.hashtags) ? data.hashtags : []), ...extractHashtags(description)]),
      isShort: Boolean(data.is_short ?? isShort),
      duration,
      durationSeconds: duration,
      thumbnail: safeThumb,
      thumbnailUrl: safeThumb,
      thumbnails:
        Array.isArray(data.thumbnails) && data.thumbnails.length > 0
          ? data.thumbnails.filter((t) => t && isSafePublicHttpsUrl(t.url))
          : safeThumb
            ? [{ label: "HD Thumbnail", url: safeThumb, quality: "hd" }]
            : [],
      formats,
      extractorUsed: "extractor-api",
      backendConfigured: true,
      notice:
        formats.length === 0
          ? "The extraction backend returned metadata, but no downloadable MP4/MP3 streams were available (the video may be private or restricted)."
          : null,
    };
  } catch {
    return null;
  }
}

/* ----------------------------- 2. LOCAL YT-DLP ---------------------------- */

interface YtDlpFormat {
  format_id?: string;
  ext?: string;
  url?: string;
  height?: number;
  width?: number;
  vcodec?: string;
  acodec?: string;
  filesize?: number;
  filesize_approx?: number;
  tbr?: number;
  protocol?: string;
}

interface YtDlpJson {
  title?: string;
  uploader?: string;
  channel?: string;
  description?: string;
  tags?: string[];
  duration?: number;
  thumbnail?: string;
  formats?: YtDlpFormat[];
  is_live?: boolean;
}

async function tryLocalYtDlp(
  canonicalUrl: string,
  platform: DownloaderPlatform,
  id: string,
  isShort: boolean,
): Promise<{ result: ExtractedMediaResult | null; installed: boolean }> {
  const { ytDlpPath } = getExtractorEnv();
  try {
    const { stdout } = await execFileAsync(
      ytDlpPath,
      [
        "--dump-single-json",
        "--no-warnings",
        "--no-playlist",
        "--skip-download",
        canonicalUrl,
      ],
      { timeout: 22_000, maxBuffer: 15 * 1024 * 1024 },
    );

    const data = JSON.parse(stdout) as YtDlpJson;
    if (data.is_live) {
      return {
        installed: true,
        result: null,
      };
    }

    const title = (data.title || (platform === "youtube" ? `YouTube Video (${id})` : `Instagram Reel (${id})`)).trim();
    const description = (data.description || "").trim();
    const rawFormats = Array.isArray(data.formats) ? data.formats : [];
    const formats: VideoFormatOption[] = [];

    if (platform === "youtube") {
      // Offer crisp MP4 presets (1080p / 720p / 360p) + Audio MP3 via direct muxed URL or yt-dlp streaming.
      const targets = [1080, 720, 360];
      for (const h of targets) {
        const directProg = rawFormats
          .filter(
            (f) =>
              f.ext === "mp4" &&
              f.vcodec &&
              f.vcodec !== "none" &&
              f.acodec &&
              f.acodec !== "none" &&
              typeof f.height === "number" &&
              f.height <= h &&
              f.url &&
              isSafePublicHttpsUrl(f.url),
          )
          .sort((a, b) => (b.height ?? 0) - (a.height ?? 0))[0];

        const hasAdaptive = rawFormats.some(
          (f) => f.vcodec && f.vcodec !== "none" && typeof f.height === "number" && f.height >= Math.min(h, 480),
        );

        if (directProg && directProg.height === h && directProg.url) {
          formats.push(
            makeFormatOption({
              label: `${h}p MP4`,
              quality: `${h}p`,
              ext: "mp4",
              filesize: directProg.filesize ?? directProg.filesize_approx ?? null,
              formatId: directProg.format_id,
              url: directProg.url,
              title,
              fallbackId: `yt-${id}`,
              hasAudio: true,
            }),
          );
        } else if (hasAdaptive || directProg) {
          const matchingSize =
            rawFormats.find((f) => f.ext === "mp4" && f.height === h)?.filesize ??
            directProg?.filesize ??
            null;
          formats.push(
            makeFormatOption({
              label: `${h}p MP4`,
              quality: `${h}p`,
              ext: "mp4",
              filesize: matchingSize,
              formatId: `h${h}`,
              canonicalUrl,
              title,
              fallbackId: `yt-${id}`,
              hasAudio: true,
              useYtDlpStream: true,
            }),
          );
        }
      }

      // Add Audio option (prefer direct m4a/mp3 or yt-dlp stream)
      const audioFmt = rawFormats
        .filter((f) => (!f.vcodec || f.vcodec === "none") && f.acodec && f.acodec !== "none" && f.url && isSafePublicHttpsUrl(f.url))
        .sort((a, b) => (b.tbr ?? 0) - (a.tbr ?? 0))[0];

      if (audioFmt?.url) {
        formats.push(
          makeFormatOption({
            label: `Audio (${(audioFmt.ext || "m4a").toUpperCase()})`,
            quality: "audio",
            ext: audioFmt.ext === "mp3" ? "mp3" : "m4a",
            filesize: audioFmt.filesize ?? audioFmt.filesize_approx ?? null,
            formatId: audioFmt.format_id,
            url: audioFmt.url,
            title,
            fallbackId: `yt-${id}`,
            hasAudio: true,
            isAudioOnly: true,
          }),
        );
      } else {
        formats.push(
          makeFormatOption({
            label: "Audio MP3",
            quality: "audio",
            ext: "mp3",
            formatId: "bestaudio",
            canonicalUrl,
            title,
            fallbackId: `yt-${id}`,
            hasAudio: true,
            isAudioOnly: true,
            useYtDlpStream: true,
          }),
        );
      }
    } else {
      // Instagram: best MP4 video with audio
      const bestProg = rawFormats
        .filter((f) => f.ext === "mp4" && f.vcodec && f.vcodec !== "none" && f.url && isSafePublicHttpsUrl(f.url))
        .sort((a, b) => {
          const aAudio = a.acodec && a.acodec !== "none" ? 1 : 0;
          const bAudio = b.acodec && b.acodec !== "none" ? 1 : 0;
          if (bAudio !== aAudio) return bAudio - aAudio;
          return (b.height ?? 0) - (a.height ?? 0);
        })[0];

      if (bestProg?.url) {
        formats.push(
          makeFormatOption({
            label: bestProg.height ? `${bestProg.height}p MP4` : "HD MP4",
            quality: bestProg.height ? `${bestProg.height}p` : "hd",
            ext: "mp4",
            filesize: bestProg.filesize ?? bestProg.filesize_approx ?? null,
            formatId: bestProg.format_id,
            url: bestProg.url,
            title,
            fallbackId: `ig-${id}`,
            hasAudio: Boolean(bestProg.acodec && bestProg.acodec !== "none"),
          }),
        );
      } else {
        formats.push(
          makeFormatOption({
            label: "Best MP4",
            quality: "best",
            ext: "mp4",
            formatId: "best",
            canonicalUrl,
            title,
            fallbackId: `ig-${id}`,
            hasAudio: true,
            useYtDlpStream: true,
          }),
        );
      }
    }

    const safeThumb = data.thumbnail && isSafePublicHttpsUrl(data.thumbnail) ? data.thumbnail : null;
    const thumbnails: ThumbnailOption[] =
      platform === "youtube"
        ? [
            { label: "Max Resolution (HD)", url: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, quality: "maxres", width: 1280, height: 720 },
            { label: "High Quality", url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, quality: "hq", width: 480, height: 360 },
          ]
        : safeThumb
          ? [{ label: "Cover Thumbnail", url: safeThumb, quality: "cover" }]
          : [];

    const duration = typeof data.duration === "number" && Number.isFinite(data.duration) ? Math.round(data.duration) : null;
    const hashtags = extractHashtags(`${title}\n${description}`);
    const tags = uniqueStrings(
      Array.isArray(data.tags) && data.tags.length > 0 ? data.tags : hashtags.map((h) => h.replace(/^#/, "")),
    );

    return {
      installed: true,
      result: {
        ok: true,
        platform,
        id,
        canonicalUrl,
        title,
        author: data.channel || data.uploader || null,
        description,
        tags,
        hashtags,
        isShort,
        duration,
        durationSeconds: duration,
        thumbnail: thumbnails[0]?.url ?? safeThumb,
        thumbnailUrl: thumbnails[0]?.url ?? safeThumb,
        thumbnails,
        formats,
        extractorUsed: "yt-dlp",
        backendConfigured: true,
        notice: null,
      },
    };
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === "ENOENT") {
      return { installed: false, result: null };
    }
    return { installed: true, result: null };
  }
}

/* ----------------------------- 3. COBALT FALLBACK ------------------------- */

async function requestCobaltSingle(
  canonicalUrl: string,
  bodyExtra: Record<string, unknown>,
): Promise<{ url: string; filename?: string } | null> {
  const { cobaltApiUrl, cobaltApiKey } = getExtractorEnv();
  if (!cobaltApiUrl) return null;
  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    if (cobaltApiKey) headers.Authorization = `Api-Key ${cobaltApiKey}`;
    const res = await fetchWithTimeout(cobaltApiUrl, {
      method: "POST",
      headers,
      body: JSON.stringify({ url: canonicalUrl, ...bodyExtra }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: string;
      url?: string;
      filename?: string;
      picker?: { type?: string; url?: string }[];
    };
    if (data.url && (data.status === "tunnel" || data.status === "redirect" || data.status === "stream")) {
      return isSafePublicHttpsUrl(data.url) ? { url: data.url, filename: data.filename } : null;
    }
    if (data.status === "picker" && Array.isArray(data.picker)) {
      const vid = data.picker.find((p) => p.type === "video" && p.url && isSafePublicHttpsUrl(p.url));
      if (vid?.url) return { url: vid.url };
    }
    return null;
  } catch {
    return null;
  }
}

async function tryCobaltFormats(
  canonicalUrl: string,
  platform: DownloaderPlatform,
  title: string,
  fallbackId: string,
): Promise<VideoFormatOption[]> {
  const { cobaltApiUrl } = getExtractorEnv();
  if (!cobaltApiUrl) return [];

  if (platform === "instagram") {
    const best = await requestCobaltSingle(canonicalUrl, { videoQuality: "720" });
    if (!best) return [];
    return [
      makeFormatOption({
        label: "MP4 Video (HD)",
        quality: "hd",
        ext: "mp4",
        url: best.url,
        title,
        fallbackId,
        hasAudio: true,
      }),
    ];
  }

  const [q1080, q720, q360, audio] = await Promise.all([
    requestCobaltSingle(canonicalUrl, { videoQuality: "1080" }),
    requestCobaltSingle(canonicalUrl, { videoQuality: "720" }),
    requestCobaltSingle(canonicalUrl, { videoQuality: "360" }),
    requestCobaltSingle(canonicalUrl, { downloadMode: "audio", audioFormat: "mp3" }),
  ]);

  const formats: VideoFormatOption[] = [];
  const seen = new Set<string>();
  const candidates: { label: string; quality: string; ext: string; hit: { url: string } | null; audioOnly?: boolean }[] = [
    { label: "1080p MP4", quality: "1080p", ext: "mp4", hit: q1080 },
    { label: "720p MP4", quality: "720p", ext: "mp4", hit: q720 },
    { label: "360p MP4", quality: "360p", ext: "mp4", hit: q360 },
    { label: "Audio MP3", quality: "audio", ext: "mp3", hit: audio, audioOnly: true },
  ];

  for (const c of candidates) {
    if (!c.hit?.url || seen.has(c.hit.url)) continue;
    seen.add(c.hit.url);
    formats.push(
      makeFormatOption({
        label: c.label,
        quality: c.quality,
        ext: c.ext,
        url: c.hit.url,
        title,
        fallbackId,
        hasAudio: true,
        isAudioOnly: c.audioOnly,
      }),
    );
  }
  return formats;
}

/* ----------------------------- 4. RAPIDAPI FALLBACK ----------------------- */

async function tryRapidApiFormats(
  canonicalUrl: string,
  platform: DownloaderPlatform,
  fallbackId: string,
): Promise<{
  formats: VideoFormatOption[];
  title?: string;
  description?: string;
  thumbnailUrl?: string;
  durationSeconds?: number | null;
}> {
  const { rapidApiKey, rapidApiHost } = getExtractorEnv();
  if (!rapidApiKey || !rapidApiHost) return { formats: [] };
  // Hosts like "instagram-downloader-...p.rapidapi.com" expose GET /fetch?url=... for Instagram only.
  const useFetchPath = /instagram-downloader/i.test(rapidApiHost);
  if (useFetchPath && platform !== "instagram") return { formats: [] };

  try {
    const endpoint = useFetchPath
      ? new URL(`https://${rapidApiHost}/fetch`)
      : new URL(`https://${rapidApiHost}/`);
    endpoint.searchParams.set("url", canonicalUrl);
    if (!useFetchPath) endpoint.searchParams.set("platform", platform);
    const res = await fetchWithTimeout(endpoint.toString(), {
      method: "GET",
      headers: {
        "x-rapidapi-key": rapidApiKey,
        "x-rapidapi-host": rapidApiHost,
        Accept: "application/json",
      },
    });
    if (!res.ok) return { formats: [] };
    const data = (await res.json()) as {
      ok?: boolean;
      type?: string;
      title?: string;
      description?: string;
      caption?: string;
      thumbnail?: string;
      thumbnail_url?: string;
      height?: number;
      width?: number;
      duration?: number;
      download_url?: string;
      downloadUrl?: string;
      url?: string;
      medias?: {
        url?: string;
        quality?: string;
        ext?: string;
        extension?: string;
        size?: number;
        filesize?: number;
        videoAvailable?: boolean;
        audioAvailable?: boolean;
      }[];
    };

    const caption = typeof data.caption === "string" ? data.caption.trim() : "";
    const titleFromCaption = caption ? (caption.split(/\r?\n/)[0] || "").trim().slice(0, 100) : "";
    const title = (data.title || "").trim() || titleFromCaption || fallbackId;
    const formats: VideoFormatOption[] = [];

    if (Array.isArray(data.medias)) {
      for (const m of data.medias) {
        if (!m.url || !isSafePublicHttpsUrl(m.url)) continue;
        const ext = (m.ext || m.extension || "mp4").toLowerCase();
        const isAudio = m.videoAvailable === false && m.audioAvailable !== false;
        formats.push(
          makeFormatOption({
            label: isAudio ? `Audio (${ext.toUpperCase()})` : `${m.quality || "MP4"} (${ext.toUpperCase()})`,
            quality: m.quality || (isAudio ? "audio" : "hd"),
            ext,
            filesize: m.filesize ?? m.size ?? null,
            url: m.url,
            title,
            fallbackId,
            hasAudio: m.audioAvailable,
            isAudioOnly: isAudio,
          }),
        );
      }
    }

    // Single-media responses: { ok, type, download_url, thumbnail_url, caption, ... }
    const directUrl = data.download_url || data.downloadUrl || data.url || "";
    if (formats.length === 0 && directUrl && isSafePublicHttpsUrl(directUrl)) {
      const mediaType = (data.type || "").toLowerCase();
      const isAudio = mediaType === "audio";
      const isImage = mediaType === "image" || /\.(jpe?g|png|webp)(\?|$)/i.test(directUrl);
      const ext = isAudio ? "mp3" : isImage ? "jpg" : "mp4";
      const heightLabel = typeof data.height === "number" && data.height > 0 ? `${data.height}p` : "hd";
      formats.push(
        makeFormatOption({
          label: isAudio
            ? "Audio (MP3)"
            : isImage
              ? `Image (${heightLabel})`
              : `MP4 Video (${heightLabel})`,
          quality: heightLabel,
          ext,
          url: directUrl,
          title,
          fallbackId,
          hasAudio: !isImage,
          isAudioOnly: isAudio,
        }),
      );
    }

    const rawThumb = data.thumbnail_url || data.thumbnail || "";
    const durationSeconds =
      typeof data.duration === "number" && Number.isFinite(data.duration) && data.duration > 0
        ? Math.round(data.duration)
        : null;

    return {
      formats,
      title: data.title || titleFromCaption || undefined,
      description: data.description || caption || undefined,
      thumbnailUrl: rawThumb && isSafePublicHttpsUrl(rawThumb) ? rawThumb : undefined,
      durationSeconds,
    };
  } catch {
    return { formats: [] };
  }
}

/* ----------------------------- 5. PUBLIC METADATA ------------------------- */

async function extractYouTubePublic(
  id: string,
  canonicalUrl: string,
  isShortHint: boolean,
  ytDlpInstalled: boolean,
): Promise<ExtractOutcome> {
  const maxResUrl = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const sdUrl = `https://i.ytimg.com/vi/${id}/sddefault.jpg`;
  const hqUrl = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  const [maxExists, oembedRes, watchRes, rapid] = await Promise.all([
    probeUrlExists(maxResUrl),
    fetchWithTimeout(`https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`).catch(() => null),
    fetchWithTimeout(`https://www.youtube.com/watch?v=${id}&hl=en`, {
      headers: { "User-Agent": BROWSER_UA, "Accept-Language": "en-US,en;q=0.9" },
    }).catch(() => null),
    tryRapidApiFormats(canonicalUrl, "youtube", `yt-${id}`),
  ]);

  let title = "";
  let author: string | null = null;
  let description = "";
  let tags: string[] = [];
  let durationSeconds: number | null = null;
  let isShort = isShortHint;

  if (oembedRes?.ok) {
    try {
      const oembed = (await oembedRes.json()) as { title?: string; author_name?: string };
      title = (oembed.title || "").trim();
      author = (oembed.author_name || "").trim() || null;
    } catch {
      // ignore
    }
  } else if (oembedRes && (oembedRes.status === 401 || oembedRes.status === 403)) {
    return {
      ok: false,
      status: 403,
      error: "This YouTube video appears to be private, age-restricted, or unavailable.",
    };
  } else if (oembedRes && oembedRes.status === 404) {
    return {
      ok: false,
      status: 404,
      error: "YouTube video not found. Check the URL and confirm the video is public.",
    };
  }

  if (watchRes?.ok) {
    const html = (await watchRes.text()).slice(0, 2_500_000);
    const player = extractPlayerResponseJson(html);
    const details = (player?.videoDetails ?? null) as {
      title?: string;
      author?: string;
      shortDescription?: string;
      keywords?: string[];
      lengthSeconds?: string;
      isPrivate?: boolean;
    } | null;

    if (details?.isPrivate) {
      return { ok: false, status: 403, error: "This YouTube video is private and cannot be downloaded." };
    }
    if (details?.title && !title) title = details.title.trim();
    if (details?.author && !author) author = details.author.trim();
    if (details?.shortDescription) description = details.shortDescription.trim();
    if (Array.isArray(details?.keywords)) tags = uniqueStrings(details.keywords, 60);
    if (details?.lengthSeconds) {
      const parsedLen = Number.parseInt(details.lengthSeconds, 10);
      if (Number.isFinite(parsedLen) && parsedLen > 0) durationSeconds = parsedLen;
    }

    if (!description) description = extractMeta(html, "og:description") || extractMeta(html, "description") || "";
    if (tags.length === 0) {
      const kw = extractMeta(html, "keywords");
      if (kw) tags = uniqueStrings(kw.split(","), 60);
    }
    if (!title) title = (extractMeta(html, "og:title") || "").replace(/\s*-\s*YouTube$/i, "").trim();
    if (html.includes(`"isShort":true`) || canonicalUrl.includes("/shorts/")) isShort = true;
  }

  if (!title) title = rapid.title || `YouTube Video (${id})`;
  if (!description && rapid.description) description = rapid.description;

  const cobaltFormats = await tryCobaltFormats(canonicalUrl, "youtube", title, `yt-${id}`);
  const formats = [...cobaltFormats, ...rapid.formats];

  const thumbnails: ThumbnailOption[] = [];
  if (maxExists) thumbnails.push({ label: "Max Resolution (HD)", url: maxResUrl, quality: "maxres", width: 1280, height: 720 });
  thumbnails.push({ label: "Standard Definition", url: sdUrl, quality: "sd", width: 640, height: 480 });
  thumbnails.push({ label: "High Quality", url: hqUrl, quality: "hq", width: 480, height: 360 });

  const backendConfigured = ytDlpInstalled || hasAnyRemoteBackend("youtube");
  const extractorUsed = cobaltFormats.length > 0 ? "cobalt" : rapid.formats.length > 0 ? "rapidapi" : "public-meta";

  return {
    ok: true,
    platform: "youtube",
    id,
    canonicalUrl,
    title,
    author,
    description,
    tags,
    hashtags: extractHashtags(`${title}\n${description}`),
    isShort,
    duration: durationSeconds,
    durationSeconds,
    thumbnail: thumbnails[0]?.url ?? hqUrl,
    thumbnailUrl: thumbnails[0]?.url ?? hqUrl,
    thumbnails,
    formats,
    extractorUsed,
    backendConfigured,
    notice:
      formats.length === 0
        ? backendConfigured
          ? "Metadata and HD thumbnails loaded, but no MP4 streams were returned for this video. It may be age-restricted, live, private, or temporarily rate-limited by YouTube."
          : missingBackendNotice()
        : null,
  };
}

async function extractInstagramPublic(
  shortcode: string,
  canonicalUrl: string,
  isShort: boolean,
  ytDlpInstalled: boolean,
): Promise<ExtractOutcome> {
  const [pageRes, rapid] = await Promise.all([
    fetchWithTimeout(canonicalUrl, {
      headers: {
        "User-Agent": BROWSER_UA,
        "Accept-Language": "en-US,en;q=0.9",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      redirect: "follow",
    }).catch(() => null),
    tryRapidApiFormats(canonicalUrl, "instagram", `ig-${shortcode}`),
  ]);

  let title = rapid.title || "";
  let description = rapid.description || "";
  let author: string | null = null;
  let thumbnailUrl: string | null = rapid.thumbnailUrl ?? null;
  const ogFormats: VideoFormatOption[] = [];

  if (pageRes?.ok) {
    const html = (await pageRes.text()).slice(0, 1_500_000);
    const ogTitle = extractMeta(html, "og:title") ?? "";
    const ogDesc = extractMeta(html, "og:description") ?? "";
    const ogImage = extractMeta(html, "og:image");
    const ogVideo = extractMeta(html, "og:video") || extractMeta(html, "og:video:secure_url");

    const loginWall =
      (!ogTitle || /^(login|log in|instagram)\b/i.test(ogTitle)) &&
      /create an account|log in to instagram/i.test(ogDesc);

    if (!loginWall) {
      if (!title && ogTitle) {
        const cleanedTitle = ogTitle.replace(/\s*[•·|]\s*Instagram.*$/i, "").trim();
        if (cleanedTitle && !/^instagram$/i.test(cleanedTitle)) title = cleanedTitle;
      }
      if (!description && ogDesc) {
        const quoted = ogDesc.match(/on Instagram:\s*["“]([\s\S]+)["”]\s*$/i);
        description = (quoted?.[1] ?? ogDesc).trim();
      }
      const authorMatch = ogTitle.match(/^([^(@]+?)\s*(?:on Instagram|\(@([^)]+)\))/i);
      if (authorMatch?.[2]) author = `@${authorMatch[2].trim()}`;
      else if (authorMatch?.[1]) author = authorMatch[1].trim();

      if (!thumbnailUrl && ogImage && isSafePublicHttpsUrl(ogImage) && !/rsrc\.php|static\.cdninstagram\.com\/rsrc/i.test(ogImage)) {
        thumbnailUrl = ogImage;
      }
      if (ogVideo && isSafePublicHttpsUrl(ogVideo)) {
        ogFormats.push(
          makeFormatOption({
            label: "MP4 Video",
            quality: "hd",
            ext: "mp4",
            url: ogVideo,
            title: title || `Instagram Reel (${shortcode})`,
            fallbackId: `ig-${shortcode}`,
            hasAudio: true,
          }),
        );
      }
    }
  }

  const finalTitle = title || `Instagram Reel (${shortcode})`;
  const cobaltFormats = await tryCobaltFormats(canonicalUrl, "instagram", finalTitle, `ig-${shortcode}`);
  const formats = [...cobaltFormats, ...rapid.formats, ...ogFormats];
  const hashtags = extractHashtags(`${finalTitle}\n${description}`);
  const thumbnails: ThumbnailOption[] = thumbnailUrl
    ? [{ label: "Cover Thumbnail", url: thumbnailUrl, quality: "cover" }]
    : [];
  const backendConfigured = ytDlpInstalled || hasAnyRemoteBackend("instagram");

  if (!thumbnailUrl && !description && formats.length === 0) {
    return {
      ok: false,
      status: backendConfigured ? 422 : 503,
      error: backendConfigured
        ? "Instagram blocked public access to this Reel (or the account/post is private). Confirm the Reel is public and try again."
        : `Instagram blocked anonymous scraping and ${missingBackendNotice()}`,
    };
  }

  const extractorUsed = cobaltFormats.length > 0 ? "cobalt" : rapid.formats.length > 0 ? "rapidapi" : "public-meta";

  return {
    ok: true,
    platform: "instagram",
    id: shortcode,
    canonicalUrl,
    title: finalTitle,
    author,
    description,
    tags: hashtags.map((h) => h.replace(/^#/, "")),
    hashtags,
    isShort,
    duration: rapid.durationSeconds ?? null,
    durationSeconds: rapid.durationSeconds ?? null,
    thumbnail: thumbnailUrl,
    thumbnailUrl,
    thumbnails,
    formats,
    extractorUsed,
    backendConfigured,
    notice:
      formats.length === 0
        ? backendConfigured
          ? "Cover and caption loaded, but no downloadable MP4 stream was returned (this post may be a photo or private/restricted)."
          : missingBackendNotice()
        : null,
  };
}

/* -------------------------------- ENTRYPOINT ------------------------------ */

export async function extractMediaFromUrl(
  rawUrl: string,
  expectedPlatform?: DownloaderPlatform,
): Promise<ExtractOutcome> {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) {
    return { ok: false, status: 400, error: "Paste a valid YouTube or Instagram video URL." };
  }

  const parsed = parseVideoUrl(trimmed);
  if (parsed.embedType === "none" || !parsed.providerId || !parsed.canonicalUrl) {
    return {
      ok: false,
      status: 400,
      error: parsed.error || "Only public youtube.com, youtu.be, youtube.com/shorts, instagram.com/reel, and instagram.com/p links are supported.",
    };
  }

  const platform: DownloaderPlatform = parsed.embedType === "youtube" ? "youtube" : "instagram";
  if (expectedPlatform && platform !== expectedPlatform) {
    return {
      ok: false,
      status: 400,
      error:
        expectedPlatform === "youtube"
          ? "That looks like an Instagram link. Switch to Insta Downloader."
          : "That looks like a YouTube link. Switch to YT Downloader.",
    };
  }

  // 1) Primary configured HTTP yt-dlp microservice
  const custom = await tryCustomExtractorApi(parsed.canonicalUrl, platform, parsed.providerId, parsed.isShort);
  if (custom) return custom;

  // 2) Local yt-dlp CLI (when installed on container/host)
  const ytDlpAttempt = await tryLocalYtDlp(parsed.canonicalUrl, platform, parsed.providerId, parsed.isShort);
  if (ytDlpAttempt.result) return ytDlpAttempt.result;

  // 3) Public metadata + Cobalt / RapidAPI fallbacks
  try {
    if (platform === "youtube") {
      return await extractYouTubePublic(parsed.providerId, parsed.canonicalUrl, parsed.isShort, ytDlpAttempt.installed);
    }
    return await extractInstagramPublic(parsed.providerId, parsed.canonicalUrl, parsed.isShort, ytDlpAttempt.installed);
  } catch (error) {
    return {
      ok: false,
      status: 502,
      error:
        error instanceof Error && error.name === "AbortError"
          ? "Timed out reaching the platform. Please try again in a moment."
          : "Could not fetch media details. The video may be private, removed, or geo-restricted.",
    };
  }
}
