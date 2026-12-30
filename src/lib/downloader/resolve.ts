import { getYtDlpCommand } from "@/lib/downloader/binaries";
import { DownloaderError } from "@/lib/downloader/errors";
import { resolveWithYtDlp } from "@/lib/downloader/ytdlp";
import { resolveYouTube } from "@/lib/downloader/youtube";
import type { ResolveResult } from "@/lib/downloader/types";
import { parseVideoUrl } from "@/lib/embedParser";

/**
 * Resolve any public YouTube or Instagram video/reel URL into downloadable
 * formats + thumbnails. Input is validated and canonicalised first.
 */
export async function resolveVideo(rawUrl: string): Promise<ResolveResult> {
  const parsed = parseVideoUrl(rawUrl);
  if (parsed.error || !parsed.canonicalUrl || parsed.embedType === "none") {
    throw new DownloaderError(parsed.error || "Paste a valid YouTube or Instagram video link.", {
      code: "INVALID_URL",
      status: 400,
    });
  }

  if (parsed.embedType === "youtube" && parsed.providerId) {
    try {
      return await resolveYouTube(parsed.providerId);
    } catch (primaryError) {
      // Fallback: yt-dlp (if installed) can sometimes read videos InnerTube refuses.
      const ytdlp = await getYtDlpCommand();
      if (!ytdlp) throw primaryError;
      try {
        return await resolveWithYtDlp(parsed.canonicalUrl, "youtube");
      } catch {
        throw primaryError;
      }
    }
  }

  // Instagram: always via yt-dlp (Instagram blocks anonymous pure-JS scraping).
  const ytdlp = await getYtDlpCommand();
  if (!ytdlp) {
    throw new DownloaderError("Instagram downloads are not available on this server right now.", {
      code: "NO_YTDLP",
      status: 503,
      hint: "Install yt-dlp on the server (or set YTDLP_PATH) and add an Instagram cookies file via YTDLP_COOKIES_FILE. YouTube downloads work without it.",
    });
  }
  return resolveWithYtDlp(parsed.canonicalUrl, "instagram");
}
