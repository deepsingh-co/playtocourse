"use client";

import Link from "next/link";
import { ArrowRight, Clock3, Copy, ExternalLink } from "lucide-react";
import { ResourceHub } from "@/components/ResourceHub";
import { useToast } from "@/components/Toast";
import { VideoEmbed } from "@/components/VideoEmbed";
import { VideoThumbnail } from "@/components/VideoThumbnail";
import { copyToClipboard } from "@/lib/copy";
import { formatDate } from "@/lib/format";
import type { Channel, VideoWithResources } from "@/lib/types";

export function VideoCard({
  video,
  channel,
}: {
  video: VideoWithResources;
  channel: Pick<Channel, "name" | "handle" | "platform" | "accent_color">;
}) {
  const { toast } = useToast();
  const isInstaEmbed = channel.platform === "insta" && video.embed_type === "instagram";

  async function handleCopyDescription() {
    const ok = await copyToClipboard(video.blog_script);
    toast(ok ? "Video description copied!" : "Could not copy description.", ok ? "success" : "error");
  }

  return (
    <article className="brut-card overflow-hidden transition-all duration-100 hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-brut-hover">
      {/* Top Split: Left Real Embed / Thumbnail Link | Right Real Title + Description + Copy */}
      <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="flex flex-col gap-2">
          {isInstaEmbed ? (
            <VideoEmbed
              videoUrl={video.video_url}
              embedType={video.embed_type}
              title={video.title}
              compact
            />
          ) : (
            <>
              <Link href={`/video/${video.slug}`} className="block overflow-hidden rounded-xl">
                <VideoThumbnail video={video} channel={channel} />
              </Link>
              <a
                href={video.video_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border-2 border-ink bg-paper px-3 py-1.5 text-[11px] font-black uppercase hover:bg-sun"
              >
                Watch on {channel.platform === "youtube" ? "YouTube" : "Instagram"}
                <ExternalLink className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
              </a>
            </>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <Link
                href={`/video/${video.slug}`}
                className="block text-xl font-black leading-tight tracking-[-0.025em] hover:underline hover:decoration-2 hover:underline-offset-2 sm:text-2xl"
              >
                {video.title}
              </Link>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-ink/60">
                <Clock3 className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                {formatDate(video.created_at) || "Published"}
              </p>
            </div>
            {video.blog_script.trim() ? (
              <button
                type="button"
                onClick={() => void handleCopyDescription()}
                className="brut-btn brut-btn-sm shrink-0 bg-paper px-3 py-1.5 text-[10px]"
              >
                <Copy className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                Copy Description
              </button>
            ) : null}
          </div>

          <div className="thin-scrollbar max-h-48 overflow-y-auto rounded-xl border-2 border-ink/20 bg-white/75 p-3">
            {video.blog_script.trim() ? (
              <p className="whitespace-pre-wrap break-words text-sm font-medium leading-relaxed text-ink/85">
                {video.blog_script}
              </p>
            ) : (
              <p className="text-sm font-medium italic text-ink/50">
                No description provided for this {channel.platform === "insta" ? "Reel" : "video"}.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link href={`/video/${video.slug}`} className="brut-btn brut-btn-sm bg-sun px-4 py-2 text-xs">
              Open Video Page
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom: Exact RESOURCES FOR THIS VIDEO bar */}
      <ResourceHub resources={video.resources} layout="bar" compact />
    </article>
  );
}
