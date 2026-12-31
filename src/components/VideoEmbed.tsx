import { ExternalLink, Play } from "lucide-react";
import { getEmbedUrl, getExternalWatchUrl, parseVideoUrl } from "@/lib/embedParser";
import type { EmbedType } from "@/lib/types";
import { cn } from "@/lib/format";

export function VideoEmbed({
  videoUrl,
  embedType,
  title,
  compact = false,
  className,
}: {
  videoUrl: string;
  embedType: EmbedType;
  title: string;
  compact?: boolean;
  className?: string;
}) {
  const parsed = parseVideoUrl(videoUrl);
  const embedUrl = getEmbedUrl(videoUrl, embedType);
  const externalUrl = getExternalWatchUrl(videoUrl, embedType);

  if (embedType === "youtube" && embedUrl) {
    if (parsed.isShort) {
      return (
        <div className={cn("flex w-full justify-center", className)}>
          <div className="relative aspect-[9/16] w-full max-w-[340px] overflow-hidden rounded-xl border-brut border-ink bg-ink">
            <iframe
              src={embedUrl}
              title={`${title} — YouTube Short player`}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              loading="lazy"
            />
          </div>
        </div>
      );
    }
    return (
      <div
        className={cn(
          "relative aspect-video w-full overflow-hidden rounded-xl border-brut border-ink bg-ink",
          className,
        )}
      >
        <iframe
          src={embedUrl}
          title={`${title} — YouTube video player`}
          className="absolute inset-0 h-full w-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
        />
      </div>
    );
  }

  if (embedType === "instagram" && embedUrl) {
    return (
      <div className={cn("flex w-full flex-col items-center gap-3", className)}>
        <div
          className="relative w-full max-w-[360px] overflow-hidden rounded-xl border-brut border-ink bg-white"
          style={{ aspectRatio: compact ? "3 / 4" : "9 / 14", maxHeight: compact ? 460 : 560 }}
        >
          <iframe
            src={embedUrl}
            title={`${title} — Instagram video`}
            className="absolute inset-0 h-full w-full"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            loading="lazy"
            scrolling="no"
          />
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <a
            href={externalUrl ?? videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="brut-btn brut-btn-sm bg-lav"
          >
            Open on Instagram <ExternalLink className="h-3.5 w-3.5" strokeWidth={2.8} />
          </a>
          <p className="max-w-[300px] text-center text-[11px] font-semibold leading-snug text-ink/60">
            Private or restricted reels cannot always be embedded. The button above opens it directly on Instagram.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 rounded-xl border-brut border-ink bg-ink px-6 py-12 text-center text-paper", className)}>
      <span className="flex h-14 w-14 items-center justify-center rounded-full border-brut border-paper bg-coral text-ink">
        <Play className="h-6 w-6 translate-x-0.5" strokeWidth={2.8} />
      </span>
      <div>
        <p className="text-base font-black uppercase">Video preview unavailable</p>
        <p className="mt-1 text-sm font-medium text-paper/70">Open the original post to watch this video.</p>
      </div>
      {/^https?:\/\//i.test(videoUrl) ? (
        <a href={videoUrl} target="_blank" rel="noopener noreferrer" className="brut-btn brut-btn-sm bg-sun text-ink">
          Open original <ExternalLink className="h-3.5 w-3.5" strokeWidth={2.8} />
        </a>
      ) : null}
    </div>
  );
}
