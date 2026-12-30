import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { ResourceBadges } from "@/components/PlatformBadges";
import { VideoThumbnail } from "@/components/VideoThumbnail";
import { contentStats, excerptFromText } from "@/lib/blog";
import { formatDate } from "@/lib/format";
import type { Channel, VideoWithResources } from "@/lib/types";

export function VideoCard({
  video,
  channel,
}: {
  video: VideoWithResources;
  channel: Pick<Channel, "name" | "handle" | "platform" | "accent_color">;
}) {
  const excerpt = video.excerpt?.trim() || excerptFromText(video.blog_content, 120);
  const { minutes } = contentStats(video.blog_content);

  return (
    <article className="brut-card group flex h-full flex-col gap-3 p-3 transition-all duration-100 hover:-translate-x-[1.5px] hover:-translate-y-[1.5px] hover:shadow-brut-hover sm:p-4">
      <VideoThumbnail video={video} channel={channel} badgeText="BLOG GUIDE" />

      <div className="flex flex-1 flex-col px-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-code text-[10px] font-bold uppercase tracking-wide text-ink/55">
          <span>{formatDate(video.created_at)}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
            {minutes} min read
          </span>
        </div>

        <h3 className="mt-1.5 text-[17px] font-black leading-tight tracking-[-0.02em] sm:text-lg">{video.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug text-ink/70">{excerpt}</p>

        <div className="mt-3">
          <ResourceBadges resources={video.resources} />
        </div>

        <div className="mt-4 flex-1" />

        <Link
          href={`/blog/${video.slug}`}
          className="brut-btn w-full bg-sun py-2.5 text-[13px] sm:text-sm"
          aria-label={`Read the guide: ${video.title}`}
        >
          Read Guide
          <ArrowRight className="h-4 w-4 transition-transform duration-100 group-hover:translate-x-1" strokeWidth={3} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
