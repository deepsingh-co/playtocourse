import { execFile } from "node:child_process";
import fs from "node:fs";

interface BinaryCache {
  __ptcDownloaderBins?: {
    ffmpeg?: { value: string | null; at: number };
    ytdlp?: { value: string[] | null; at: number };
  };
}

const CACHE_MS = 60_000;

function runVersion(cmd: string, args: string[], timeoutMs = 5000): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const child = execFile(
        cmd,
        args,
        { timeout: timeoutMs, windowsHide: true, maxBuffer: 1024 * 512 },
        (error) => resolve(!error),
      );
      child.on("error", () => resolve(false));
    } catch {
      resolve(false);
    }
  });
}

/** Absolute path (or bare command) for ffmpeg, or null when it is not installed. */
export async function getFfmpegPath(): Promise<string | null> {
  const store = globalThis as unknown as BinaryCache;
  if (!store.__ptcDownloaderBins) store.__ptcDownloaderBins = {};
  const cached = store.__ptcDownloaderBins.ffmpeg;
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;

  const configured = process.env.FFMPEG_PATH?.trim();
  let value: string | null = null;
  if (configured && (await runVersion(configured, ["-version"]))) {
    value = configured;
  } else if (!configured && (await runVersion("ffmpeg", ["-version"]))) {
    value = "ffmpeg";
  }
  store.__ptcDownloaderBins.ffmpeg = { value, at: Date.now() };
  return value;
}

/**
 * Command prefix for yt-dlp: an explicit YTDLP_PATH, the `yt-dlp` binary, or a
 * Python module install (`python -m yt_dlp`). Returns null when unavailable.
 */
export async function getYtDlpCommand(): Promise<string[] | null> {
  const store = globalThis as unknown as BinaryCache;
  if (!store.__ptcDownloaderBins) store.__ptcDownloaderBins = {};
  const cached = store.__ptcDownloaderBins.ytdlp;
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;

  const candidates: string[][] = [];
  const configured = process.env.YTDLP_PATH?.trim();
  if (configured) candidates.push([configured]);
  candidates.push(["yt-dlp"], ["python", "-m", "yt_dlp"], ["py", "-m", "yt_dlp"], ["python3", "-m", "yt_dlp"]);

  let value: string[] | null = null;
  for (const candidate of candidates) {
    if (await runVersion(candidate[0], [...candidate.slice(1), "--version"], 6000)) {
      value = candidate;
      break;
    }
  }
  store.__ptcDownloaderBins.ytdlp = { value, at: Date.now() };
  return value;
}

/** Cookies file for yt-dlp — only ever read from server env, never from the client. */
export function getYtDlpCookiesFile(): string | null {
  const configured = process.env.YTDLP_COOKIES_FILE?.trim();
  if (!configured) return null;
  try {
    return fs.existsSync(configured) ? configured : null;
  } catch {
    return null;
  }
}

export function resetBinaryCache(): void {
  const store = globalThis as unknown as BinaryCache;
  store.__ptcDownloaderBins = {};
}
