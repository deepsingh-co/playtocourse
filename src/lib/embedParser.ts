import type { EmbedType } from "@/lib/types";

export interface ParsedVideoUrl {
  embedType: EmbedType;
  providerId: string | null;
  shortcode: string | null;
  embedUrl: string | null;
  thumbnailUrl: string | null;
  canonicalUrl: string | null;
  isShort: boolean;
  error: string | null;
}

const EMPTY: ParsedVideoUrl = {
  embedType: "none",
  providerId: null,
  shortcode: null,
  embedUrl: null,
  thumbnailUrl: null,
  canonicalUrl: null,
  isShort: false,
  error: null,
};

function normaliseUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(withProtocol);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

function parseYouTube(url: URL): ParsedVideoUrl | null {
  const host = url.hostname.replace(/^www\.|^m\.|^music\./i, "").toLowerCase();
  if (host !== "youtube.com" && host !== "youtu.be" && host !== "youtube-nocookie.com") return null;

  let id: string | null = null;
  let isShort = false;
  if (host === "youtu.be") {
    id = url.pathname.split("/").filter(Boolean)[0] ?? null;
  } else if (url.searchParams.get("v")) {
    id = url.searchParams.get("v");
  } else {
    const parts = url.pathname.split("/").filter(Boolean);
    if (["shorts", "embed", "live", "v"].includes(parts[0] ?? "")) {
      id = parts[1] ?? null;
      isShort = parts[0] === "shorts";
    }
  }

  if (!id || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
    return { ...EMPTY, error: "Could not find a valid YouTube video ID in this link." };
  }

  return {
    embedType: "youtube",
    providerId: id,
    shortcode: null,
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    canonicalUrl: isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
    isShort,
    error: null,
  };
}

function parseInstagram(url: URL): ParsedVideoUrl | null {
  const host = url.hostname.replace(/^www\.|^m\./i, "").toLowerCase();
  if (host !== "instagram.com" && host !== "instagr.am") return null;

  const parts = url.pathname.split("/").filter(Boolean);
  const kind = (parts[0] ?? "").toLowerCase();
  const shortcode = parts[1] ?? null;
  if (!shortcode || !["reel", "reels", "p", "tv"].includes(kind) || !/^[A-Za-z0-9_-]{5,30}$/.test(shortcode)) {
    return { ...EMPTY, error: "Paste a public Instagram reel or post link (instagram.com/reel/... or /p/...)." };
  }
  const embedKind = kind === "reels" || kind === "reel" ? "reel" : kind === "tv" ? "tv" : "p";
  return {
    embedType: "instagram",
    providerId: shortcode,
    shortcode,
    embedUrl: `https://www.instagram.com/${embedKind}/${shortcode}/embed`,
    thumbnailUrl: null,
    canonicalUrl: `https://www.instagram.com/${embedKind}/${shortcode}/`,
    isShort: embedKind === "reel",
    error: null,
  };
}

export function parseVideoUrl(raw: string): ParsedVideoUrl {
  const url = normaliseUrl(raw);
  if (!url) {
    return { ...EMPTY, error: raw.trim() ? "Enter a valid URL." : null };
  }
  const yt = parseYouTube(url);
  if (yt) return yt;
  const ig = parseInstagram(url);
  if (ig) return ig;
  return { ...EMPTY, error: "Only YouTube and Instagram links are supported." };
}

export function getEmbedUrl(videoUrl: string, embedType?: EmbedType): string | null {
  const parsed = parseVideoUrl(videoUrl);
  if (embedType && parsed.embedType !== embedType) return null;
  return parsed.embedUrl;
}

export function getAutoThumbnail(videoUrl: string): string | null {
  return parseVideoUrl(videoUrl).thumbnailUrl;
}

/** Instagram iframes cannot always tell us when a post is private/removed; expose a helper for the UI. */
export function getExternalWatchUrl(videoUrl: string, embedType: EmbedType): string | null {
  if (embedType === "instagram") return parseVideoUrl(videoUrl).canonicalUrl ?? videoUrl;
  return videoUrl;
}
