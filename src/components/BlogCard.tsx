import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { ResourceBadges } from "@/components/PlatformBadges";
import { VideoThumbnail } from "@/components/VideoThumbnail";
import { formatDate } from "@/lib/format";
import type { BlogCardData } from "@/lib/types";

export function BlogCard({ post, compact = false }: { post: BlogCardData; compact?: boolean }) {
  return (
    <article className="brut-card group flex h-full flex-col gap-3 p-3 transition-all duration-100 hover:-translate-x-[1.5px] hover:-translate-y-[1.5px] hover:shadow-brut-hover sm:p-4">
      <Link
        href={`/blog/${post.slug}`}
        tabIndex={-1}
        aria-hidden="true"
        className="block focus-visible:outline-none"
      >
        <VideoThumbnail
          video={{
            title: post.title,
            thumbnail_url: post.thumbnail_url,
            video_url: post.video_url,
            embed_type: post.embed_type,
            resources: post.resources,
          }}
          channel={{
            name: post.channel.name,
            platform: post.channel.platform,
            accent_color: post.channel.accent_color,
          }}
          badgeText="BLOG GUIDE"
        />
      </Link>

      <div className="flex flex-1 flex-col px-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <Link
            href={`/channel/${post.channel.slug}`}
            className="inline-flex min-w-0 items-center gap-1.5 text-[12px] font-black leading-none tracking-tight hover:underline hover:decoration-2 hover:underline-offset-2"
          >
            <ChannelAvatar
              name={post.channel.name}
              avatarUrl={post.channel.avatar_url}
              accent={post.channel.accent_color}
              size="sm"
              className="!h-6 !w-6 border-2 text-[9px] shadow-none"
            />
            <span className="truncate">{post.channel.name}</span>
          </Link>
          <span className="font-mono-code text-[10px] font-bold uppercase tracking-wide text-ink/50">
            {post.channel.handle}
          </span>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono-code text-[10px] font-bold uppercase tracking-wide text-ink/55">
          <span>{formatDate(post.created_at)}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
            {post.readMinutes} min read
          </span>
        </div>

        <h3 className="mt-1.5 text-[18px] font-black leading-tight tracking-[-0.025em] sm:text-xl">
          <Link href={`/blog/${post.slug}`} className="hover:underline hover:decoration-[3px] hover:underline-offset-4">
            {post.title}
          </Link>
        </h3>

        {!compact ? (
          <p className="mt-1.5 line-clamp-3 text-sm font-medium leading-snug text-ink/70">{post.excerpt}</p>
        ) : null}

        <div className="mt-3">
          <ResourceBadges resources={post.resources} />
        </div>

        <div className="mt-4 flex-1" />

        <Link
          href={`/blog/${post.slug}`}
          className="brut-btn w-full bg-sun py-2.5 text-[13px] sm:text-sm"
          aria-label={`Read the guide: ${post.title}`}
        >
          Read Guide
          <ArrowRight
            className="h-4 w-4 transition-transform duration-100 group-hover:translate-x-1"
            strokeWidth={3}
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}
