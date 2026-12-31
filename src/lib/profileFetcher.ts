import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { isSupabaseConfigured } from "@/lib/config";
import { safeFileName } from "@/lib/format";
import { getMockUploadsDir } from "@/lib/mock-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Channel, Platform } from "@/lib/types";

export const AVATARS_BUCKET = "ptc-avatars";

const FETCH_TIMEOUT_MS = 10_000;
const MAX_HTML_BYTES = 2 * 1024 * 1024;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const ALLOWED_PROFILE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "instagram.com",
  "www.instagram.com",
]);

const ALLOWED_AVATAR_HOST_SUFFIXES = [
  ".googleusercontent.com",
  ".ggpht.com",
  ".ytimg.com",
  ".cdninstagram.com",
  ".fbcdn.net",
  ".instagram.com",
];

export interface ProfileFetchResult {
  ok: boolean;
  platform: Platform;
  sourceUrl: string;
  name?: string;
  bio?: string;
  avatarUrl?: string | null;
  remoteAvatarUrl?: string | null;
  rateLimited?: boolean;
  error?: string;
}

export function isAllowedProfileUrl(rawUrl: string, expectedPlatform?: Platform): URL | null {
  let url: URL;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase();
  if (!ALLOWED_PROFILE_HOSTS.has(host)) return null;
  if (expectedPlatform === "youtube" && !host.includes("youtube.com")) return null;
  if (expectedPlatform === "insta" && !host.includes("instagram.com")) return null;
  url.protocol = "https:";
  return url;
}

function isAllowedAvatarHost(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return ALLOWED_AVATAR_HOST_SUFFIXES.some((suffix) => host === suffix.slice(1) || host.endsWith(suffix));
  } catch {
    return false;
  }
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function extractMetaContent(html: string, key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["'][^>]*>`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`, "i"),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) {
      const decoded = decodeHtmlEntities(match[1]).trim();
      if (decoded) return decoded;
    }
  }
  return null;
}

function extractLinkHref(html: string, rel: string): string | null {
  const escaped = rel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<link[^>]+rel=["']${escaped}["'][^>]+href=["']([^"']+)["'][^>]*>`, "i");
  const match = html.match(re);
  return match?.[1] ? decodeHtmlEntities(match[1]).trim() : null;
}

function extractJsonStringValue(html: string, field: string): string | null {
  const escaped = field.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`"${escaped}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`);
  const match = html.match(re);
  if (!match?.[1]) return null;
  try {
    return JSON.parse(`"${match[1]}"`) as string;
  } catch {
    return null;
  }
}

async function fetchTextLimited(url: string, headers: Record<string, string>): Promise<{ status: number; body: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "GET",
      headers,
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
    });
    const text = await response.text();
    return { status: response.status, body: text.slice(0, MAX_HTML_BYTES) };
  } finally {
    clearTimeout(timer);
  }
}

function extractInstagramProfile(html: string, handle: string): {
  name?: string;
  bio?: string;
  remoteAvatarUrl: string | null;
  blocked: boolean;
} {
  const ogTitle = extractMetaContent(html, "og:title") ?? "";
  const ogDesc = extractMetaContent(html, "og:description") ?? "";
  const ogImage = extractMetaContent(html, "og:image");

  const looksLikeLoginWall =
    !ogTitle ||
    /^(login|log in|instagram)\b/i.test(ogTitle) ||
    /create an account or log in to instagram/i.test(ogDesc) ||
    html.includes('"/accounts/login/"') && !ogTitle.includes("@");

  if (looksLikeLoginWall && !ogImage) {
    return { remoteAvatarUrl: null, blocked: true };
  }

  let name: string | undefined;
  if (ogTitle) {
    // Typical format: "Display Name (@handle) • Instagram photos and videos"
    const cleaned = ogTitle
      .replace(/\s*[•·|]\s*Instagram.*$/i, "")
      .replace(/\s*\(@[^)]+\)\s*$/i, "")
      .trim();
    if (cleaned && !/^instagram$/i.test(cleaned)) {
      name = cleaned.slice(0, 60);
    }
  }

  let bio: string | undefined;
  if (ogDesc) {
    // Typical format: "12K Followers, 100 Following, 45 Posts - See Instagram photos and videos from Name (@handle)"
    // Or: "12K Followers... - Bio text here"
    const colonQuote = ogDesc.match(/on Instagram:\s*["“]([\s\S]+)["”]\s*$/i);
    if (colonQuote?.[1]) {
      bio = colonQuote[1].trim().slice(0, 320);
    } else if (!/see instagram photos and videos from/i.test(ogDesc) && !/create an account/i.test(ogDesc)) {
      const cleaned = ogDesc
        .replace(/^[\d.,KMB]+\s+Followers,?\s*[\d.,KMB]+\s+Following,?\s*[\d.,KMB]+\s+Posts\s*[-–—]\s*/i, "")
        .trim();
      if (cleaned) bio = cleaned.slice(0, 320);
    }
  }

  const validImage = ogImage && isAllowedAvatarHost(ogImage) && !/static\.cdninstagram\.com\/rsrc/i.test(ogImage)
    ? ogImage
    : null;

  const hasUsefulData = Boolean(name || bio || validImage);
  if (!hasUsefulData && handle) {
    return { remoteAvatarUrl: null, blocked: true };
  }

  return { name, bio, remoteAvatarUrl: validImage, blocked: false };
}

function extractYouTubeProfile(html: string): {
  name?: string;
  bio?: string;
  remoteAvatarUrl: string | null;
} {
  const ogTitle = extractMetaContent(html, "og:title");
  const ogDesc = extractMetaContent(html, "og:description");
  const ogImage = extractMetaContent(html, "og:image") || extractLinkHref(html, "image_src");

  const metaIdx = html.indexOf('"channelMetadataRenderer"');
  const slice = metaIdx >= 0 ? html.slice(metaIdx, metaIdx + 20_000) : "";

  const metaTitle = slice ? extractJsonStringValue(slice, "title") : null;
  const metaDesc = slice ? extractJsonStringValue(slice, "description") : null;

  let avatarFromJson: string | null = null;
  if (slice) {
    const thumbMatch = slice.match(/"avatar"\s*:\s*\{\s*"thumbnails"\s*:\s*\[\s*\{[^}]*"url"\s*:\s*"([^"]+)"/);
    if (thumbMatch?.[1]) {
      try {
        avatarFromJson = JSON.parse(`"${thumbMatch[1]}"`) as string;
      } catch {
        avatarFromJson = thumbMatch[1];
      }
    }
  }

  const rawName = (metaTitle || ogTitle || "").replace(/\s*-\s*YouTube$/i, "").trim();
  const rawBio = (metaDesc || ogDesc || "").trim();
  const rawAvatar = ogImage || avatarFromJson;

  return {
    name: rawName ? rawName.slice(0, 60) : undefined,
    bio: rawBio ? rawBio.slice(0, 320) : undefined,
    remoteAvatarUrl: rawAvatar && isAllowedAvatarHost(rawAvatar) ? rawAvatar : null,
  };
}

function extFromContentType(contentType: string): string {
  const lower = contentType.toLowerCase();
  if (lower.includes("png")) return "png";
  if (lower.includes("webp")) return "webp";
  if (lower.includes("gif")) return "gif";
  return "jpg";
}

export async function cacheAvatarImage(remoteUrl: string, slugHint: string): Promise<string | null> {
  if (!isAllowedAvatarHost(remoteUrl)) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(remoteUrl, {
      method: "GET",
      headers: { "User-Agent": BROWSER_UA, Accept: "image/avif,image/webp,image/*,*/*;q=0.8" },
      redirect: "follow",
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) return null;
    if (!isAllowedAvatarHost(response.url || remoteUrl)) return null;

    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (!contentType.startsWith("image/") || contentType.includes("svg")) return null;

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength === 0 || buffer.byteLength > MAX_AVATAR_BYTES) return null;

    const ext = extFromContentType(contentType);
    const storedName = `avatar-${safeFileName(slugHint)}-${randomBytes(4).toString("hex")}.${ext}`;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      const objectPath = `avatars/${storedName}`;
      const { error } = await supabase.storage.from(AVATARS_BUCKET).upload(objectPath, buffer, {
        contentType: contentType.split(";")[0] || "image/jpeg",
        cacheControl: "2592000",
        upsert: true,
      });
      if (error) return null;
      const { data } = supabase.storage.from(AVATARS_BUCKET).getPublicUrl(objectPath);
      return data.publicUrl;
    }

    const dir = getMockUploadsDir();
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, storedName), buffer);
    return `/api/files/${encodeURIComponent(storedName)}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchChannelProfile(channel: Pick<Channel, "slug" | "platform" | "handle" | "profile_url">): Promise<ProfileFetchResult> {
  const safeUrl = isAllowedProfileUrl(channel.profile_url, channel.platform);
  if (!safeUrl) {
    return {
      ok: false,
      platform: channel.platform,
      sourceUrl: channel.profile_url,
      error: `Invalid ${channel.platform === "youtube" ? "YouTube" : "Instagram"} profile URL.`,
    };
  }

  try {
    const { status, body } = await fetchTextLimited(safeUrl.toString(), {
      "User-Agent": BROWSER_UA,
      "Accept-Language": "en-US,en;q=0.9",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    });

    if (status === 429 || status === 401 || status === 403) {
      return {
        ok: false,
        platform: channel.platform,
        sourceUrl: safeUrl.toString(),
        rateLimited: true,
        error: `${channel.platform === "insta" ? "Instagram" : "YouTube"} rate-limited automated fetch (HTTP ${status}). You can upload the real logo & bio manually.`,
      };
    }

    if (status >= 400) {
      return {
        ok: false,
        platform: channel.platform,
        sourceUrl: safeUrl.toString(),
        error: `Profile returned HTTP ${status}. Check that the handle exists and is public.`,
      };
    }

    if (channel.platform === "youtube") {
      const parsed = extractYouTubeProfile(body);
      if (!parsed.name && !parsed.bio && !parsed.remoteAvatarUrl) {
        return {
          ok: false,
          platform: "youtube",
          sourceUrl: safeUrl.toString(),
          error: "Could not read YouTube channel metadata from the live page.",
        };
      }
      const cachedAvatar = parsed.remoteAvatarUrl
        ? await cacheAvatarImage(parsed.remoteAvatarUrl, channel.slug)
        : null;
      return {
        ok: true,
        platform: "youtube",
        sourceUrl: safeUrl.toString(),
        name: parsed.name,
        bio: parsed.bio,
        remoteAvatarUrl: parsed.remoteAvatarUrl,
        avatarUrl: cachedAvatar,
      };
    }

    const parsed = extractInstagramProfile(body, channel.handle);
    if (parsed.blocked) {
      return {
        ok: false,
        platform: "insta",
        sourceUrl: safeUrl.toString(),
        rateLimited: true,
        error: "Instagram blocked or rate-limited automated metadata fetch. Monogram fallback kept — update logo/bio manually if needed.",
      };
    }

    const cachedAvatar = parsed.remoteAvatarUrl
      ? await cacheAvatarImage(parsed.remoteAvatarUrl, channel.slug)
      : null;

    return {
      ok: true,
      platform: "insta",
      sourceUrl: safeUrl.toString(),
      name: parsed.name,
      bio: parsed.bio,
      remoteAvatarUrl: parsed.remoteAvatarUrl,
      avatarUrl: cachedAvatar,
    };
  } catch (error) {
    return {
      ok: false,
      platform: channel.platform,
      sourceUrl: safeUrl.toString(),
      error:
        error instanceof Error && error.name === "AbortError"
          ? "Timed out connecting to the live profile page."
          : "Network error while fetching the live profile page.",
    };
  }
}
