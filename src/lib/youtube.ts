/**
 * YouTube helpers with strict URL allow-listing.
 *
 * We never fetch a user-supplied URL directly. The input is parsed into an
 * 11-character video id and every upstream request is built from that id
 * against fixed youtube.com hosts (so SSRF is not possible).
 */

export type YouTubeChapter = { startSeconds: number; title: string };
export type TranscriptSnippet = { startSeconds: number; text: string };

export type YouTubeVideoData = {
  videoId: string;
  title: string;
  channelTitle: string;
  description: string;
  durationSeconds: number;
  thumbnailUrl: string;
  chapters: YouTubeChapter[];
  transcript: TranscriptSnippet[] | null;
  transcriptLanguage: string | null;
};

export class YouTubeError extends Error {
  code: string;
  status: number;
  constructor(message: string, code = "youtube_error", status = 502) {
    super(message);
    this.name = "YouTubeError";
    this.code = code;
    this.status = status;
  }
}

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "youtube-nocookie.com",
  "youtu.be",
]);

/** Accepts common YouTube video URLs and returns a validated video id. */
export function parseYouTubeUrl(input: string): { videoId: string } | null {
  if (typeof input !== "string") return null;
  let raw = input.trim();
  if (!raw || raw.length > 500 || raw.startsWith("//")) return null;
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) {
    raw = `https://${raw}`;
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;

  let host = url.hostname.toLowerCase();
  if (host.startsWith("www.")) host = host.slice(4);
  if (host.startsWith("m.")) host = host.slice(2);
  if (host.startsWith("music.")) host = host.slice(6);
  if (!ALLOWED_HOSTS.has(host)) return null;

  let candidate: string | null = null;
  const segments = url.pathname.split("/").filter(Boolean);

  if (host === "youtu.be") {
    candidate = segments[0] ?? null;
  } else if (segments[0] === "watch") {
    candidate = url.searchParams.get("v");
  } else if (segments[0] === "shorts" || segments[0] === "embed" || segments[0] === "live" || segments[0] === "v") {
    candidate = segments[1] ?? null;
  }

  if (!candidate || !VIDEO_ID_RE.test(candidate)) return null;
  return { videoId: candidate };
}

export function parseChapters(description: string, durationSeconds: number): YouTubeChapter[] {
  if (!description) return [];
  const lines = description.split(/\r?\n/);
  const found: YouTubeChapter[] = [];

  // Matches lines such as:
  //   (0:00) Introduction
  //   00:04:48 - Lecture 0
  //   ⌨️ (1:03:10) Lists
  //   12:30 | Topic name
  const lineRe =
    /^[^\p{L}\p{N}(]*\(?((?:\d{1,2}:)?\d{1,2}:\d{2})\)?\s*(?:[-–—|:·•]\s*)?(.+)$/u;

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+/g, " ").trim();
    if (!line || line.length > 160) continue;
    const match = line.match(lineRe);
    if (!match) continue;
    const [, stamp, rawTitle] = match;
    const parts = stamp.split(":").map(Number);
    let seconds: number;
    if (parts.length === 3) {
      if (parts[1] > 59 || parts[2] > 59) continue;
      seconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
    } else {
      if (parts[1] > 59) continue;
      seconds = parts[0] * 60 + parts[1];
    }
    const title = rawTitle
      .replace(/^[-–—|:·•]\s*/, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 120);
    if (title.length < 2 || !/\p{L}/u.test(title)) continue;
    if (durationSeconds > 0 && seconds >= durationSeconds) continue;
    found.push({ startSeconds: seconds, title });
  }

  // Keep the first occurrence of each timestamp, strictly ascending.
  const seen = new Set<number>();
  const ascending: YouTubeChapter[] = [];
  for (const chapter of found) {
    if (seen.has(chapter.startSeconds)) continue;
    const prev = ascending[ascending.length - 1];
    if (prev && chapter.startSeconds <= prev.startSeconds) continue;
    seen.add(chapter.startSeconds);
    ascending.push(chapter);
  }

  if (ascending.length < 3) return [];
  if (ascending[0].startSeconds > 45) return [];
  return ascending.slice(0, 40);
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => safeFromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => safeFromCodePoint(parseInt(dec, 10)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function safeFromCodePoint(code: number): string {
  try {
    return Number.isFinite(code) ? String.fromCodePoint(code) : "";
  } catch {
    return "";
  }
}

/** Parses YouTube timedtext XML (both legacy <text> and newer <p> formats). */
export function parseTranscriptXml(xml: string): TranscriptSnippet[] {
  const out: TranscriptSnippet[] = [];
  const tagRe = /<(p|text)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(xml)) !== null) {
    const attrs = match[2] ?? "";
    const tMatch = attrs.match(/\b(?:t|start)="([\d.]+)"/i);
    if (!tMatch) continue;
    const startSeconds = Number(tMatch[1]);
    if (!Number.isFinite(startSeconds)) continue;
    const text = decodeHtmlEntities(match[3].replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim();
    if (text) out.push({ startSeconds, text });
  }
  return out;
}

export function formatTranscript(snippets: TranscriptSnippet[], maxChars = 48_000): string {
  const lines: string[] = [];
  let total = 0;
  let bucketStart = -100;
  let bucket: string[] = [];

  const flush = () => {
    if (!bucket.length) return;
    const m = Math.floor(bucketStart / 60);
    const s = Math.floor(bucketStart % 60);
    const line = `[${m}:${String(s).padStart(2, "0")}] ${bucket.join(" ")}`;
    if (total + line.length + 1 > maxChars) return false;
    lines.push(line);
    total += line.length + 1;
    bucket = [];
    return true;
  };

  for (const snippet of snippets) {
    if (snippet.startSeconds - bucketStart >= 25) {
      if (bucket.length && flush() === false) break;
      bucketStart = snippet.startSeconds;
    }
    bucket.push(snippet.text);
  }
  flush();
  return lines.join("\n").slice(0, maxChars);
}

type CaptionTrack = {
  baseUrl?: string;
  languageCode?: string;
  kind?: string;
  name?: { simpleText?: string; runs?: { text?: string }[] };
};

export function selectCaptionTrack(tracks: CaptionTrack[]): CaptionTrack | null {
  const english = tracks.filter((t) => (t.languageCode ?? "").toLowerCase().startsWith("en"));
  if (!english.length) return null;
  const usable = english.filter((t) => t.baseUrl && !t.baseUrl.includes("&exp=xpe"));
  if (!usable.length) return null;
  const manual = usable.find((t) => !t.kind);
  if (manual) return manual;
  const us = usable.find((t) => t.languageCode === "en-US" || t.languageCode === "en-GB");
  return us ?? usable[0];
}

async function fetchWithTimeout(url: string, init: RequestInit, ms: number): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(ms), cache: "no-store" });
}

async function fetchOEmbed(videoId: string): Promise<{ title: string; author: string; thumbnail: string } | null> {
  try {
    const watchUrl = encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`);
    const res = await fetchWithTimeout(
      `https://www.youtube.com/oembed?url=${watchUrl}&format=json`,
      { headers: { "User-Agent": BROWSER_UA, Accept: "application/json" } },
      8000,
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
    if (!json.title) return null;
    return {
      title: String(json.title).slice(0, 180),
      author: String(json.author_name ?? "YouTube creator").slice(0, 120),
      thumbnail: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    return null;
  }
}

function pickThumbnail(videoId: string, videoDetails: Record<string, unknown>): string {
  try {
    const thumbs = (videoDetails.thumbnail as { thumbnails?: { url?: string; width?: number }[] } | undefined)
      ?.thumbnails;
    if (Array.isArray(thumbs)) {
      const sorted = [...thumbs]
        .filter((t) => typeof t.url === "string")
        .sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
      const best = sorted[0]?.url;
      if (best && /^https:\/\/(i\.ytimg\.com|img\.youtube\.com)\//.test(best)) return best;
    }
  } catch {
    // fall through
  }
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

/**
 * Fetches public metadata, chapter markers (from the description) and an
 * English transcript for a video. Throws YouTubeError with a user-safe message.
 */
export async function fetchYouTubeData(videoId: string): Promise<YouTubeVideoData> {
  if (!VIDEO_ID_RE.test(videoId)) {
    throw new YouTubeError("That doesn't look like a YouTube video link.", "invalid_url", 400);
  }

  let html: string;
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/watch?v=${videoId}&hl=en&persist_hl=1&has_verified=1&bpctr=9999999999`,
      {
        headers: {
          "User-Agent": BROWSER_UA,
          "Accept-Language": "en-US,en;q=0.9",
          Accept: "text/html,application/xhtml+xml",
        },
      },
      12_000,
    );
    if (!res.ok) throw new Error(`watch page ${res.status}`);
    html = await res.text();
  } catch {
    const fallback = await fetchOEmbed(videoId);
    if (fallback) {
      return {
        videoId,
        title: fallback.title,
        channelTitle: fallback.author,
        description: "",
        durationSeconds: 0,
        thumbnailUrl: fallback.thumbnail,
        chapters: [],
        transcript: null,
        transcriptLanguage: null,
      };
    }
    throw new YouTubeError("YouTube didn't respond. Check the link and try again.", "youtube_unreachable", 502);
  }

  const apiKey = html.match(/"INNERTUBE_API_KEY":\s*"([a-zA-Z0-9_-]+)"/)?.[1];
  if (!apiKey) {
    const fallback = await fetchOEmbed(videoId);
    if (fallback) {
      return {
        videoId,
        title: fallback.title,
        channelTitle: fallback.author,
        description: "",
        durationSeconds: 0,
        thumbnailUrl: fallback.thumbnail,
        chapters: [],
        transcript: null,
        transcriptLanguage: null,
      };
    }
    throw new YouTubeError("We couldn't read that video. It may be private or unavailable.", "youtube_unreadable", 422);
  }

  let player: Record<string, unknown>;
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/youtubei/v1/player?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 11) gzip",
        },
        body: JSON.stringify({
          context: { client: { clientName: "ANDROID", clientVersion: "20.10.38" } },
          videoId,
        }),
      },
      12_000,
    );
    if (!res.ok) throw new Error(`player ${res.status}`);
    player = (await res.json()) as Record<string, unknown>;
  } catch {
    throw new YouTubeError("YouTube didn't respond. Try again in a moment.", "youtube_unreachable", 502);
  }

  const playability = player.playabilityStatus as { status?: string; reason?: string } | undefined;
  if (playability?.status && playability.status !== "OK") {
    const reason = playability.reason ?? "";
    if (/private/i.test(reason)) {
      throw new YouTubeError("That video is private. Try a public video.", "video_private", 422);
    }
    if (/age/i.test(reason)) {
      throw new YouTubeError("Age-restricted videos can't be imported. Try another video.", "video_age_restricted", 422);
    }
    throw new YouTubeError("That video isn't available right now. Try a different public video.", "video_unavailable", 422);
  }

  const details = (player.videoDetails ?? {}) as Record<string, unknown>;
  const title = String(details.title ?? "").trim().slice(0, 180);
  if (!title) {
    throw new YouTubeError("We couldn't read that video's details. Try a different public video.", "video_unavailable", 422);
  }
  const channelTitle = String(details.author ?? "YouTube creator").trim().slice(0, 120);
  const description = String(details.shortDescription ?? "");
  const durationSeconds = Math.max(0, Math.floor(Number(details.lengthSeconds ?? 0)) || 0);
  const chapters = parseChapters(description, durationSeconds);

  // Transcript: best-effort. A missing transcript should never block a build.
  let transcript: TranscriptSnippet[] | null = null;
  let transcriptLanguage: string | null = null;
  try {
    const captionLists = player.captions as
      | { playerCaptionsTracklistRenderer?: { captionTracks?: CaptionTrack[] } }
      | undefined;
    const tracks = captionLists?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
    const chosen = selectCaptionTrack(tracks);
    if (chosen?.baseUrl) {
      const capRes = await fetchWithTimeout(
        chosen.baseUrl,
        { headers: { "User-Agent": BROWSER_UA, "Accept-Language": "en-US,en;q=0.9" } },
        15_000,
      );
      if (capRes.ok) {
        const xml = await capRes.text();
        const parsed = parseTranscriptXml(xml);
        if (parsed.length >= 3) {
          transcript = parsed;
          transcriptLanguage = chosen.languageCode ?? "en";
        }
      }
    }
  } catch {
    transcript = null;
  }

  return {
    videoId,
    title,
    channelTitle,
    description,
    durationSeconds,
    thumbnailUrl: pickThumbnail(videoId, details),
    chapters,
    transcript,
    transcriptLanguage,
  };
}
