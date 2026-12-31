"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ClipboardPaste,
  Copy,
  Download,
  ExternalLink,
  Hash,
  Image as ImageIcon,
  Loader2,
  ShieldCheck,
  Sparkles,
  Tag,
  Video,
  X,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import { copyToClipboard } from "@/lib/copy";
import type { DownloaderPlatform, ExtractedMediaResult, VideoFormatOption } from "@/lib/downloader";
import { cn, safeFileName } from "@/lib/format";

function buildThumbnailHref(url: string, filename: string): string {
  return `/api/downloader/stream?url=${encodeURIComponent(url)}&filename=${encodeURIComponent(filename)}`;
}

function formatFileSize(bytes?: number | null): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function DownloaderTool({ mode }: { mode: DownloaderPlatform }) {
  const { toast } = useToast();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractedMediaResult | null>(null);
  const [selectedThumbIndex, setSelectedThumbIndex] = useState(0);
  const [selectedFormatIndex, setSelectedFormatIndex] = useState(0);

  const isYouTube = mode === "youtube";
  const accentBg = isYouTube ? "bg-sun" : "bg-sky";
  const ctaLabel = isYouTube ? "GET VIDEO & DATA" : "GET REEL & DATA";
  const placeholder = isYouTube
    ? "Paste YouTube Video or Shorts URL (e.g. https://www.youtube.com/watch?v=...)"
    : "Paste Instagram Reel or Post URL (e.g. https://www.instagram.com/reel/...)";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError(`Paste a public ${isYouTube ? "YouTube" : "Instagram"} URL first.`);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/downloader/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed, platform: mode }),
      });
      const data = (await response.json()) as ExtractedMediaResult | { ok: false; error?: string };
      if (!response.ok || !data.ok) {
        setError(("error" in data && data.error) || "Could not extract details from that URL.");
        return;
      }
      setResult(data);
      setSelectedThumbIndex(0);
      setSelectedFormatIndex(0);
      toast(`${isYouTube ? "YouTube" : "Instagram"} details ready!`, "success");
    } catch {
      setError("Network error while extracting details. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function triggerStreamDownload(href: string, filename: string, key: string) {
    if (downloadingKey) return;
    setDownloadingKey(key);
    try {
      const response = await fetch(href, { cache: "no-store" });
      if (!response.ok) {
        let message = `Download failed (HTTP ${response.status}).`;
        try {
          const json = (await response.json()) as { error?: string };
          if (json.error) message = json.error;
        } catch {
          // non-JSON error
        }
        toast(message, "error");
        setError(message);
        return;
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
      toast(`Downloading ${filename}`, "success");
    } catch {
      toast("Network error while downloading file.", "error");
    } finally {
      setDownloadingKey(null);
    }
  }

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        setError(null);
      }
    } catch {
      toast("Paste manually using Ctrl+V / Cmd+V.", "info");
    }
  }

  async function handleCopy(text: string, label: string) {
    if (!text) return;
    const ok = await copyToClipboard(text);
    toast(ok ? `${label} copied!` : "Copy failed — select and copy manually.", ok ? "success" : "error");
  }

  const activeThumb = result?.thumbnails[selectedThumbIndex] ?? null;
  const activeFormat: VideoFormatOption | null = result?.formats[selectedFormatIndex] ?? null;
  const baseFilename = result ? safeFileName(result.title || `${mode}-${result.id}`).slice(0, 60) : mode;

  return (
    <div className="mx-auto w-full max-w-5xl">
      {/* Centered Neo-Brutalist Input Box */}
      <form onSubmit={handleSubmit} className="brut-card-lg overflow-hidden">
        <div className={cn("window-chrome justify-between", accentBg)}>
          <div className="flex items-center gap-1.5">
            <span className="window-dot bg-paper" />
            <span className="window-dot bg-ink" />
            <span className="window-dot bg-paper" />
            <span className="ml-2 text-[11px] font-black uppercase tracking-wide">
              {isYouTube ? "YouTube Downloader · MP4 + HD Thumbnail + Tags" : "Instagram Downloader · MP4 + Cover + Caption"}
            </span>
          </div>
          <span className="hidden font-mono-code text-[10px] font-bold uppercase text-ink/70 sm:inline">
            No login required
          </span>
        </div>

        <div className="p-4 sm:p-6">
          <label htmlFor={`${mode}-url-input`} className="brut-label">
            {isYouTube ? "YouTube Video or Shorts Link" : "Instagram Reel or Post Link"}
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <input
                id={`${mode}-url-input`}
                type="url"
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  if (error) setError(null);
                }}
                placeholder={placeholder}
                className="brut-input pr-20 font-mono-code text-sm"
                autoComplete="off"
                spellCheck={false}
              />
              <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
                {url ? (
                  <button
                    type="button"
                    onClick={() => {
                      setUrl("");
                      setError(null);
                      setResult(null);
                    }}
                    aria-label="Clear URL"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-ink bg-coral/80 hover:bg-coral"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handlePaste()}
                    className="inline-flex h-7 items-center gap-1 rounded-lg border-2 border-ink bg-paper px-2 text-[10px] font-black uppercase hover:bg-lime"
                  >
                    <ClipboardPaste className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                    Paste
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={cn("brut-btn shrink-0 px-6 py-3 text-sm sm:text-base", accentBg)}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} aria-hidden="true" />
                  Extracting…
                </>
              ) : (
                <>
                  {ctaLabel}
                  <ArrowRight className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                </>
              )}
            </button>
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-ink/60">
            <ShieldCheck className="h-4 w-4 shrink-0 text-ink/70" strokeWidth={2.6} aria-hidden="true" />
            Download only content you own or have permission to reuse.
          </p>
        </div>
      </form>

      {/* Error State */}
      {error ? (
        <div role="alert" className="brut-card mt-6 flex items-start gap-3 bg-coral/25 p-4 sm:p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-brut border-ink bg-coral shadow-brut-sm">
            <AlertTriangle className="h-5 w-5" strokeWidth={2.8} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black uppercase tracking-wide">Action required</p>
            <p className="mt-1 text-sm font-medium text-ink/85">{error}</p>
          </div>
        </div>
      ) : null}

      {/* Output Card */}
      {result ? (
        <section aria-label="Extracted media results" className="brut-card-lg mt-7 overflow-hidden animate-pop-in">
          <div
            className={cn(
              "flex flex-wrap items-center justify-between gap-2 border-b-brut border-ink px-4 py-3 sm:px-6",
              isYouTube ? "bg-lime" : "bg-lav",
            )}
          >
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wide">
              <Sparkles className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
              {result.platform === "youtube"
                ? result.isShort
                  ? "YouTube Short (9:16)"
                  : "YouTube Video (16:9)"
                : "Instagram Reel / Post"}
              {result.duration ? (
                <span className="font-mono-code text-[10px] opacity-75">
                  · {Math.floor(result.duration / 60)}:{String(result.duration % 60).padStart(2, "0")}
                </span>
              ) : null}
            </p>
            <a
              href={result.canonicalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="brut-pill bg-paper hover:bg-sun"
            >
              Open original
              <ExternalLink className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
            </a>
          </div>

          <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-start">
            {/* Media Preview + Real Downloads */}
            <div className="flex flex-col gap-4">
              {activeThumb ? (
                <div className="overflow-hidden rounded-2xl border-brut border-ink bg-ink shadow-brut-sm">
                  <div
                    className={cn(
                      "relative w-full",
                      result.isShort && !isYouTube ? "aspect-[9/16] max-h-[420px]" : "aspect-video",
                    )}
                  >
                    <img
                      src={activeThumb.url}
                      alt={`${result.title} thumbnail`}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-2xl border-brut border-ink bg-paper text-sm font-black uppercase text-ink/50">
                  No cover preview available
                </div>
              )}

              {/* Thumbnail Download */}
              {result.thumbnails.length > 0 && activeThumb ? (
                <div className="flex flex-col gap-2">
                  {result.thumbnails.length > 1 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {result.thumbnails.map((thumb, idx) => (
                        <button
                          key={thumb.url}
                          type="button"
                          onClick={() => setSelectedThumbIndex(idx)}
                          className={cn(
                            "brut-pill",
                            idx === selectedThumbIndex ? "bg-sun shadow-brut-sm" : "bg-paper hover:bg-white",
                          )}
                        >
                          <ImageIcon className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                          {thumb.label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    disabled={downloadingKey === "thumb"}
                    onClick={() =>
                      void triggerStreamDownload(
                        buildThumbnailHref(activeThumb.url, `${baseFilename}-${activeThumb.quality}.jpg`),
                        `${baseFilename}-${activeThumb.quality}.jpg`,
                        "thumb",
                      )
                    }
                    className={cn("brut-btn w-full py-3", isYouTube ? "bg-sun" : "bg-sky")}
                  >
                    {downloadingKey === "thumb" ? (
                      <Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} aria-hidden="true" />
                    ) : (
                      <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    )}
                    {isYouTube ? "DOWNLOAD THUMBNAIL (HD JPG)" : "DOWNLOAD THUMBNAIL"}
                  </button>
                </div>
              ) : null}

              {/* Real MP4 / MP3 Download Controls */}
              {result.formats.length > 0 && activeFormat ? (
                <div className="flex flex-col gap-3 rounded-2xl border-brut border-ink bg-white p-4 shadow-brut-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide">
                      <Video className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                      {isYouTube ? "Select Video / Audio Quality" : "Reel MP4 Download"}
                    </span>
                    <span className="brut-pill bg-paper text-[10px]">
                      {result.extractorUsed}
                    </span>
                  </div>

                  {result.formats.length > 1 ? (
                    <div className="flex flex-col gap-2">
                      <select
                        value={selectedFormatIndex}
                        onChange={(event) => setSelectedFormatIndex(Number(event.target.value))}
                        aria-label="Select download format"
                        className="brut-input py-2 text-sm font-black uppercase"
                      >
                        {result.formats.map((format, idx) => {
                          const sizeText = formatFileSize(format.filesize);
                          return (
                            <option key={`${format.label}-${idx}`} value={idx}>
                              {format.label}
                              {sizeText ? ` (${sizeText})` : ""}
                            </option>
                          );
                        })}
                      </select>
                      <div className="flex flex-wrap gap-1.5">
                        {result.formats.map((format, idx) => (
                          <button
                            key={`${format.label}-chip-${idx}`}
                            type="button"
                            onClick={() => setSelectedFormatIndex(idx)}
                            className={cn(
                              "rounded-lg border-2 border-ink px-2.5 py-1 text-[11px] font-black uppercase transition-colors",
                              idx === selectedFormatIndex ? "bg-lime shadow-brut-sm" : "bg-paper hover:bg-sun",
                            )}
                          >
                            {format.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    disabled={downloadingKey === "video"}
                    onClick={() =>
                      void triggerStreamDownload(
                        activeFormat.streamUrl,
                        `${baseFilename}.${activeFormat.ext || "mp4"}`,
                        "video",
                      )
                    }
                    className="brut-btn w-full bg-lime py-3.5 text-sm font-black sm:text-base"
                  >
                    {downloadingKey === "video" ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" strokeWidth={3} aria-hidden="true" />
                        Downloading {activeFormat.ext.toUpperCase()}…
                      </>
                    ) : (
                      <>
                        <Download className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
                        {activeFormat.isAudioOnly
                          ? `DOWNLOAD AUDIO (${activeFormat.ext.toUpperCase()})`
                          : "DOWNLOAD VIDEO (MP4)"}
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-2xl border-brut border-ink bg-sun/45 p-4 text-xs font-semibold leading-relaxed text-ink"
                >
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-ink" strokeWidth={2.8} aria-hidden="true" />
                  <div>
                    <p className="font-black uppercase tracking-wide">MP4 stream unavailable right now</p>
                    <p className="mt-1">
                      {result.notice ||
                        "No downloadable MP4 stream was returned. Configure EXTRACTOR_API_URL (yt-dlp), COBALT_API_URL, or RAPIDAPI_KEY + RAPIDAPI_HOST on the server."}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Metadata Cards */}
            <div className="flex min-w-0 flex-col gap-4">
              {/* Title */}
              <div className="rounded-2xl border-brut border-ink bg-paper p-4 shadow-brut-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="brut-pill bg-sun">{isYouTube ? "Video Title" : "Post Title"}</span>
                  <button
                    type="button"
                    onClick={() => void handleCopy(result.title, "Title")}
                    className="brut-btn brut-btn-sm bg-paper px-2.5 py-1 text-[10px]"
                  >
                    <Copy className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    Copy
                  </button>
                </div>
                <p className="mt-2.5 text-base font-black leading-snug tracking-tight sm:text-lg">
                  {result.title}
                </p>
                {result.author ? (
                  <p className="mt-1 font-mono-code text-xs font-bold text-ink/60">By {result.author}</p>
                ) : null}
              </div>

              {/* Description / Caption */}
              <div className="rounded-2xl border-brut border-ink bg-paper p-4 shadow-brut-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="brut-pill bg-sky">
                    {isYouTube ? "Full Description" : "Caption / Description"}
                  </span>
                  {result.description ? (
                    <button
                      type="button"
                      onClick={() => void handleCopy(result.description, isYouTube ? "Description" : "Caption")}
                      className="brut-btn brut-btn-sm bg-paper px-2.5 py-1 text-[10px]"
                    >
                      <Copy className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                      Copy
                    </button>
                  ) : null}
                </div>
                {result.description ? (
                  <pre className="thin-scrollbar mt-2.5 max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border-2 border-ink/20 bg-white p-3 font-mono-code text-xs leading-relaxed text-ink/90">
                    {result.description}
                  </pre>
                ) : (
                  <p className="mt-2.5 text-sm font-medium italic text-ink/50">
                    No public {isYouTube ? "description" : "caption"} exposed for this link.
                  </p>
                )}
              </div>

              {/* Tags / Hashtags */}
              <div className="rounded-2xl border-brut border-ink bg-paper p-4 shadow-brut-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="brut-pill bg-lime">
                    {isYouTube ? (
                      <>
                        <Tag className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                        Video Tags ({result.tags.length})
                      </>
                    ) : (
                      <>
                        <Hash className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                        Hashtags / Tags ({result.hashtags.length})
                      </>
                    )}
                  </span>
                  {(isYouTube ? result.tags.length > 0 : result.hashtags.length > 0) ? (
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          isYouTube ? result.tags.join(", ") : result.hashtags.join(" "),
                          isYouTube ? "All tags" : "All hashtags",
                        )
                      }
                      className="brut-btn brut-btn-sm bg-lime px-2.5 py-1 text-[10px]"
                    >
                      <Copy className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                      COPY ALL TAGS
                    </button>
                  ) : null}
                </div>

                {(isYouTube ? result.tags : result.hashtags).length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(isYouTube ? result.tags : result.hashtags).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => void handleCopy(item, `"${item}"`)}
                        title="Click to copy"
                        className="inline-flex items-center rounded-lg border-2 border-ink bg-white px-2.5 py-1 font-mono-code text-[11px] font-bold text-ink transition-colors hover:bg-sun"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2.5 text-sm font-medium italic text-ink/50">
                    {isYouTube
                      ? "No public keyword tags were attached to this video."
                      : "No hashtags found in the public caption."}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
