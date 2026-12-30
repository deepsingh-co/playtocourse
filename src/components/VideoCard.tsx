import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ResourceBadges } from "@/components/PlatformBadges";
import { VideoThumbnail } from "@/components/VideoThumbnail";
import { excerptFromScript } from "@/lib/format";
import type { Channel, VideoWithResources } from "@/lib/types";

export function VideoCard({
  video,
  channel,
}: {
  video: VideoWithResources;
  channel: Pick<Channel, "name" | "handle" | "platform" | "accent_color">;
}) {
  return (
    <article className="brut-card group flex h-full flex-col gap-3 p-3 transition-all duration-100 hover:-translate-x-[1.5px] hover:-translate-y-[1.5px] hover:shadow-brut-hover sm:p-4">
      <VideoThumbnail video={video} channel={channel} />

      <div className="flex flex-1 flex-col px-0.5">
        <h3 className="text-[17px] font-black leading-tight tracking-[-0.02em] sm:text-lg">{video.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug text-ink/70">
          {excerptFromScript(video.blog_script, 115)}
        </p>

        <div className="mt-3">
          <ResourceBadges resources={video.resources} />
        </div>

        <div className="mt-4 flex-1" />

        <Link href={`/video/${video.slug}`} className="brut-btn w-full bg-sun py-2.5 text-[13px] sm:text-sm">
          Open Video &amp; Resources
          <ArrowRight className="h-4 w-4 transition-transform duration-100 group-hover:translate-x-1" strokeWidth={3} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
