"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ClipboardPaste,
  Clock,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Info,
  Loader2,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { useToast } from "@/components/Toast";
import { cn } from "@/lib/format";
import type { DownloadFormat, ResolveResponse, ResolveResult, ThumbnailOption } from "@/lib/downloader/types";

function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return "Size shown at download";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatDuration(seconds: number | null): string | null {
  if (!seconds || seconds <= 0) return null;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface ErrorState {
  message: string;
  hint?: string;
  code?: string;
}

export function VideoDownloader({ initialUrl = "" }: { initialUrl?: string }) {
  const { toast } = useToast();
  const [url, setUrl] = useState(initialUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);
  const [result, setResult] = useState<ResolveResult | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFetch(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;
    const trimmed = url.trim();
    if (!trimmed) {
      setError({ message: "Paste a YouTube or Instagram video link first.", code: "EMPTY" });
      inputRef.current?.focus();
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/tools/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await res.json().catch(() => null)) as ResolveResponse | null;
      if (!data) {
        setError({ message: "The server returned an unexpected response. Please try again." });
        return;
      }
      if (!data.ok) {
        setError({ message: data.error, hint: data.hint, code: data.code });
        return;
      }
      setResult(data);
      window.setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch {
      setError({
        message: "Could not reach the downloader service. Check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function pasteFromClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        setUrl(text.trim());
        toast("Link pasted from clipboard.", "info");
        inputRef.current?.focus();
      } else {
        toast("Your clipboard is empty.", "info");
      }
    } catch {
      toast("Clipboard is blocked in this browser — paste with Ctrl+V instead.", "info");
      inputRef.current?.focus();
    }
  }

  function handleDownload(label: string, id: string) {
    setStarting(id);
    toast(`Starting download: ${label}`, "success");
    window.setTimeout(() => setStarting((current) => (current === id ? null : current)), 1800);
  }

  return (
    <div>
      {/* URL form */}
      <form onSubmit={handleFetch} noValidate className="brut-card-lg overflow-hidden">
        <div className="window-chrome bg-ink text-paper">
          <span className="window-dot bg-coral" />
          <span className="window-dot bg-sun" />
          <span className="window-dot bg-lime" />
          <span className="ml-2 truncate font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-paper/80 sm:text-[11px]">
            video_downloader · youtube + instagram
          </span>
        </div>

        <div className="p-4 sm:p-6">
          <label htmlFor="downloader-url" className="brut-label">
            Paste a video or reel link
          </label>
          <div className="flex flex-col gap-2.5 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink/50"
                strokeWidth={2.8}
                aria-hidden="true"
              />
              <input
                ref={inputRef}
                id="downloader-url"
                name="url"
                type="url"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=...  or  https://www.instagram.com/reel/..."
                className="brut-input py-3 pl-10 pr-24 font-mono-code text-sm"
                aria-invalid={Boolean(error?.code === "INVALID_URL")}
              />
              <button
                type="button"
                onClick={() => void pasteFromClipboard()}
                className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-lg border-2 border-ink bg-sun px-2.5 py-1.5 text-[10px] font-black uppercase leading-none tracking-wide shadow-brut-sm transition-transform hover:-translate-y-[calc(50%+1px)]"
              >
                <ClipboardPaste className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                Paste
              </button>
            </div>
            <button type="submit" disabled={loading} className="brut-btn shrink-0 bg-lime px-6 py-3 text-sm lg:min-w-[210px]">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={3} aria-hidden="true" />
                  Fetching links…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  Get Download Links
                </>
              )}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-ink/55">
            <span className="brut-pill bg-paper px-2.5 py-1 text-[9px]">YouTube videos</span>
            <span className="brut-pill bg-paper px-2.5 py-1 text-[9px]">YouTube Shorts</span>
            <span className="brut-pill bg-paper px-2.5 py-1 text-[9px]">Instagram reels</span>
            <span className="brut-pill bg-paper px-2.5 py-1 text-[9px]">Instagram video posts</span>
          </div>

          {loading ? (
            <div className="mt-4 flex items-center gap-3 rounded-xl border-2 border-dashed border-ink/30 bg-white/60 px-4 py-3" role="status" aria-live="polite">
              <Loader2 className="h-5 w-5 shrink-0 animate-spin" strokeWidth={3} aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-black uppercase tracking-tight">Reading the video…</p>
                <p className="text-xs font-medium text-ink/60">
                  Fetching the title, thumbnail and every available MP4 format. This can take a few seconds.
                </p>
              </div>
            </div>
          ) : null}
        </div>
      </form>

      {/* Error */}
      {error ? (
        <div role="alert" className="brut-card mt-5 overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b-brut border-ink bg-coral px-4 py-2.5">
            <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wide">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden="true" />
              Could not fetch that video
            </p>
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-ink bg-paper shadow-brut-sm"
            >
              <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            </button>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-sm font-extrabold leading-relaxed">{error.message}</p>
            {error.hint ? <p className="mt-2 text-xs font-semibold leading-relaxed text-ink/70">{error.hint}</p> : null}
            <ul className="mt-3 space-y-1.5 text-xs font-semibold leading-relaxed text-ink/70">
              <li>• Make sure the video or reel is public and the link is copied completely.</li>
              <li>• YouTube links look like youtube.com/watch?v=…, youtu.be/… or youtube.com/shorts/…</li>
              <li>• Instagram links look like instagram.com/reel/… or instagram.com/p/…</li>
              <li>• Private, deleted, age-restricted and paid content cannot be downloaded.</li>
            </ul>
          </div>
        </div>
      ) : null}

      {/* Result */}
      {result ? (
        <div ref={resultRef} id="result" className="mt-6 scroll-mt-24" aria-live="polite">
          {/* Video summary */}
          <section className="brut-card-lg overflow-hidden" aria-label="Video details">
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b-brut border-ink px-4 py-2.5 sm:px-5"
              style={{ backgroundColor: result.platform === "insta" ? "#FF5C77" : "#4BE3FF" }}
            >
              <p className="flex min-w-0 items-center gap-2 text-[11px] font-black uppercase tracking-wide sm:text-xs">
                <Film className="h-4 w-4 shrink-0" strokeWidth={2.8} aria-hidden="true" />
                <span className="truncate">
                  Ready to download · {result.platform === "insta" ? "Instagram" : "YouTube"}
                </span>
              </p>
              <span className="font-mono-code text-[10px] font-bold uppercase tracking-widest text-ink/60">
                {result.formats.length} video {result.formats.length === 1 ? "option" : "options"} · {result.thumbnails.length}{" "}
                thumbnails
              </span>
            </div>

            <div className="grid gap-5 p-4 sm:p-5 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
              <div className="relative overflow-hidden rounded-2xl border-brut border-ink bg-ink shadow-brut">
                {result.thumbnailUrl ? (
                  <img
                    src={result.thumbnailUrl}
                    alt={`Thumbnail for ${result.title}`}
                    className={cn("w-full object-cover", result.platform === "insta" ? "max-h-[420px]" : "aspect-video")}
                  />
                ) : (
                  <div className="flex aspect-video items-center justify-center text-paper/60">
                    <ImageIcon className="h-10 w-10" strokeWidth={2} aria-hidden="true" />
                  </div>
                )}
                {result.durationSeconds ? (
                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg border-2 border-ink bg-paper px-2 py-1 font-mono-code text-[11px] font-black shadow-brut-sm">
                    <Clock className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                    {formatDuration(result.durationSeconds)}
                  </span>
                ) : null}
              </div>

              <div className="flex min-w-0 flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="brut-pill bg-lime">{result.platform === "insta" ? "Instagram" : "YouTube"}</span>
                  {result.author ? <span className="brut-pill bg-paper">{result.author}</span> : null}
                </div>
                <h2 className="mt-2.5 text-xl font-black leading-tight tracking-[-0.03em] sm:text-2xl">{result.title}</h2>
                <p className="mt-2 break-all font-mono-code text-[11px] font-semibold text-ink/55">{result.sourceUrl}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={result.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="brut-btn brut-btn-sm bg-paper px-3.5 py-2 text-[11px]"
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                    Open original
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setError(null);
                      setUrl("");
                      inputRef.current?.focus();
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="brut-btn brut-btn-sm bg-sun px-3.5 py-2 text-[11px]"
                  >
                    Download another video
                  </button>
                </div>

                {result.notices.length > 0 ? (
                  <div className="mt-4 rounded-xl border-2 border-ink bg-sun/70 p-3 shadow-brut-sm">
                    {result.notices.map((notice) => (
                      <p key={notice} className="flex items-start gap-2 text-xs font-semibold leading-snug">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />
                        {notice}
                      </p>
                    ))}
                  </div>
                ) : null}

                <div className="mt-auto pt-4">
                  <p className="flex items-start gap-2 rounded-xl border-2 border-dashed border-ink/25 bg-white/60 px-3 py-2 text-[11px] font-semibold leading-relaxed text-ink/60">
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={2.6} aria-hidden="true" />
                    Download links are signed and expire in 30 minutes. Only download videos you own or have permission to
                    use, and respect the platform&apos;s terms and copyright.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {/* Video formats */}
            <section className="brut-card overflow-hidden" aria-labelledby="download-video-heading">
              <div className="flex items-center justify-between gap-2 border-b-brut border-ink bg-lime px-4 py-2.5">
                <h3 id="download-video-heading" className="flex items-center gap-2 text-xs font-black uppercase tracking-wide sm:text-sm">
                  <Film className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                  Download video (MP4)
                </h3>
                <span className="brut-pill bg-paper px-2.5 py-0.5 text-[9px]">{result.formats.length} options</span>
              </div>
              <ul className="flex flex-col gap-2.5 p-4">
                {result.formats.map((format: DownloadFormat) => {
                  const isStarting = starting === format.id;
                  return (
                    <li
                      key={format.id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-ink bg-white p-3 shadow-brut-sm"
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-sky font-mono-code text-[11px] font-black">
                        MP4
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-black leading-tight sm:text-[15px]">{format.label}</span>
                          {format.kind === "merge" ? (
                            <span className="brut-pill bg-lav px-2 py-0.5 text-[8px]">HD · merged</span>
                          ) : (
                            <span className="brut-pill bg-lime px-2 py-0.5 text-[8px]">Instant</span>
                          )}
                        </span>
                        <span className="mt-1 block font-mono-code text-[10px] font-bold uppercase tracking-wide text-ink/55">
                          {format.note ? `${format.note} · ` : ""}
                          {formatBytes(format.sizeBytes)}
                        </span>
                      </span>
                      <a
                        href={format.downloadUrl}
                        download=""
                        onClick={() => handleDownload(format.label, format.id)}
                        className="brut-btn brut-btn-sm shrink-0 bg-sun px-3.5 py-2 text-[11px]"
                        aria-label={`Download ${format.label} (${format.kind === "merge" ? "merged HD" : "direct MP4"})`}
                      >
                        {isStarting ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                        ) : (
                          <Download className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                        )}
                        {isStarting ? "Starting…" : "Download"}
                      </a>
                    </li>
                  );
                })}
              </ul>
              <p className="border-t-2 border-dashed border-ink/20 px-4 py-3 text-[11px] font-semibold leading-relaxed text-ink/55">
                “Instant” files download straight from the platform CDN. “HD · merged” files combine the best video and
                audio streams on our server while you download — keep the tab open until the save dialog appears.
              </p>
            </section>

            {/* Thumbnails */}
            <section className="brut-card overflow-hidden" id="thumbnail" aria-labelledby="download-thumbnail-heading">
              <div className="flex items-center justify-between gap-2 border-b-brut border-ink bg-lav px-4 py-2.5">
                <h3 id="download-thumbnail-heading" className="flex items-center gap-2 text-xs font-black uppercase tracking-wide sm:text-sm">
                  <ImageIcon className="h-4 w-4" strokeWidth={2.8} aria-hidden="true" />
                  Download thumbnail
                </h3>
                <span className="brut-pill bg-paper px-2.5 py-0.5 text-[9px]">{result.thumbnails.length} sizes</span>
              </div>
              {result.thumbnails.length > 0 ? (
                <ul className="flex flex-col gap-2.5 p-4">
                  {result.thumbnails.map((thumb: ThumbnailOption) => {
                    const isStarting = starting === thumb.id;
                    return (
                      <li
                        key={thumb.id}
                        className="flex flex-wrap items-center gap-3 rounded-xl border-2 border-ink bg-white p-2.5 shadow-brut-sm"
                      >
                        <a
                          href={thumb.previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 border-ink bg-ink"
                          aria-label={`Open thumbnail ${thumb.label} in a new tab`}
                        >
                          <img src={thumb.previewUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                        </a>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-black leading-tight">{thumb.label}</span>
                          <span className="mt-1 block font-mono-code text-[10px] font-bold uppercase tracking-wide text-ink/55">
                            {thumb.ext.toUpperCase()} image · original quality
                          </span>
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <a
                            href={thumb.previewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="brut-btn brut-btn-sm bg-paper px-2.5 py-2 text-[10px]"
                            aria-label={`Open ${thumb.label} thumbnail`}
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                            View
                          </a>
                          <a
                            href={thumb.downloadUrl}
                            download=""
                            onClick={() => handleDownload(`${thumb.label} thumbnail`, thumb.id)}
                            className="brut-btn brut-btn-sm bg-sun px-3 py-2 text-[10px]"
                            aria-label={`Download ${thumb.label} thumbnail`}
                          >
                            {isStarting ? (
                              <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                            ) : (
                              <Download className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                            )}
                            {isStarting ? "Starting…" : "Download"}
                          </a>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="p-4">
                  <p className="rounded-xl border-2 border-dashed border-ink/30 bg-white/60 px-4 py-6 text-center text-sm font-semibold text-ink/60">
                    No thumbnail was found for this post.
                  </p>
                </div>
              )}
              <p className="border-t-2 border-dashed border-ink/20 px-4 py-3 text-[11px] font-semibold leading-relaxed text-ink/55">
                Thumbnails are saved as JPG/PNG files you can use for covers, moodboards or research. Artwork still
                belongs to the creator.
              </p>
            </section>
          </div>

          <div className="mt-5 flex flex-col items-start gap-3 rounded-2xl border-brut border-ink bg-ink p-4 text-paper shadow-brut-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <p className="text-sm font-bold leading-snug">
              Want the written breakdown of this video instead?{" "}
              <span className="font-medium text-paper/70">Read it as a guide with prompts and resources.</span>
            </p>
            <Link href="/blog" className="brut-btn brut-btn-sm shrink-0 bg-lime px-4 py-2 text-[11px] text-ink">
              Browse the blog
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
