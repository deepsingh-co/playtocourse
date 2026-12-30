"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { PlatformIcon } from "@/components/PlatformBadges";
import { getAutoThumbnail } from "@/lib/embedParser";
import type { Channel, Resource, VideoWithResources } from "@/lib/types";

export function VideoThumbnail({
  video,
  channel,
  badgeText,
}: {
  video: Pick<VideoWithResources, "title" | "thumbnail_url" | "video_url" | "embed_type"> & {
    resources: Pick<Resource, "type">[];
  };
  channel: Pick<Channel, "name" | "platform" | "accent_color">;
  badgeText?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = video.thumbnail_url || getAutoThumbnail(video.video_url);
  const showImage = Boolean(src) && !failed;
  const count = video.resources.length;
  const badge = badgeText ?? `${count} ${count === 1 ? "ATTACHMENT" : "ATTACHMENTS"}`;

  return (
    <div
      className="relative aspect-video w-full overflow-hidden rounded-xl border-brut border-ink"
      style={{
        background: `radial-gradient(circle at 18% 22%, rgba(255,255,255,0.55) 0 2px, transparent 3px) 0 0 / 18px 18px, linear-gradient(135deg, ${channel.accent_color} 0%, #FBFBF5 125%)`,
      }}
    >
      {showImage ? (
        <img
          src={src ?? ""}
          alt=""
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="flex h-[62%] w-[62%] rotate-[-4deg] items-center justify-center rounded-2xl border-brut border-ink shadow-brut"
            style={{ backgroundColor: channel.accent_color }}
          >
            <PlatformIcon platform={channel.platform} className="h-12 w-12 text-ink sm:h-16 sm:w-16" />
          </div>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />

      <span className="brut-pill absolute left-2.5 top-2.5 bg-paper/95 text-[9px] shadow-brut-sm sm:text-[10px]">{badge}</span>

      <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-brut border-ink bg-sun shadow-brut sm:h-14 sm:w-14">
        <Play className="h-5 w-5 translate-x-0.5 fill-ink sm:h-6 sm:w-6" strokeWidth={2.4} aria-hidden="true" />
      </span>

      <span className="brut-pill absolute bottom-2.5 left-2.5 max-w-[70%] truncate bg-paper/95 text-[9px] shadow-brut-sm sm:text-[10px]">
        {channel.platform === "youtube" ? "YouTube" : "Instagram"}
      </span>
      <span className="brut-pill absolute bottom-2.5 right-2.5 bg-paper/95 text-[9px] shadow-brut-sm sm:text-[10px]">
        {count} {count === 1 ? "asset" : "assets"}
      </span>
    </div>
  );
}
