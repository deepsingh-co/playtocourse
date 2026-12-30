/**
 * Host allow-list for the download proxy. Only media CDN hosts that our
 * resolvers legitimately return are permitted, so the proxy can never be
 * abused as an open relay / SSRF tool.
 */
const ALLOWED_SUFFIXES = [
  "googlevideo.com",
  "ytimg.com",
  "ggpht.com",
  "googleusercontent.com",
  "cdninstagram.com",
  "fbcdn.net",
];

export function isAllowedMediaUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string" || raw.length > 4000) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  // HTTPS only, default port only, no embedded credentials.
  if (url.protocol !== "https:") return false;
  if (url.port && url.port !== "443") return false;
  if (url.username || url.password) return false;

  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!host || host.length > 253) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(":")) return false; // no raw IPs / IPv6 literals
  if (!/^[a-z0-9.-]+$/.test(host)) return false;

  return ALLOWED_SUFFIXES.some((suffix) => host === suffix || host.endsWith(`.${suffix}`));
}

export const YOUTUBE_MEDIA_UA =
  "com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12; en_US; Quest 3 Build/SQ3A.220605.009.A1) gzip";
export const YOUTUBE_MEDIA_REFERER = "https://www.youtube.com/";

/** Upstream headers used when fetching media from a given CDN family. */
export function upstreamHeadersFor(url: string, preset?: "yt" | "ig"): Record<string, string> {
  const host = (() => {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch {
      return "";
    }
  })();

  const isGoogleVideo = host.endsWith("googlevideo.com");
  if (preset === "yt" || isGoogleVideo) {
    return {
      "User-Agent": YOUTUBE_MEDIA_UA,
      Referer: YOUTUBE_MEDIA_REFERER,
    };
  }
  if (host.endsWith("ytimg.com") || host.endsWith("ggpht.com")) {
    return {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Referer: "https://www.youtube.com/",
    };
  }
  if (host.endsWith("cdninstagram.com") || host.endsWith("fbcdn.net")) {
    return {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Referer: "https://www.instagram.com/",
      Accept: "*/*",
    };
  }
  return {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  };
}
