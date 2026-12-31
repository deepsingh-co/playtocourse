import Link from "next/link";
import { ArrowRight, PlayCircle } from "lucide-react";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { PlatformPill, VerifiedSeal } from "@/components/PlatformBadges";
import { Sticker } from "@/components/Sticker";
import type { ChannelWithVideos } from "@/lib/types";

export function ChannelCard({ channel }: { channel: ChannelWithVideos }) {
  const videoCount = channel.videos.length;
  const resourceCount = channel.videos.reduce((sum, v) => sum + v.resources.length, 0);

  return (
    <div className="relative h-full">
      <Sticker color="#FFE14D" rotate={6} className="pointer-events-none absolute -top-5 right-4 z-20 min-h-[42px] px-5 text-[9px] sm:text-[10px]">
        {channel.badge || "NEW!"}
      </Sticker>

      <article className="brut-card group flex h-full flex-col overflow-hidden transition-all duration-100 hover:-translate-x-[1.5px] hover:-translate-y-[1.5px] hover:shadow-brut-hover">
        {/* Colored header strip */}
        <div className="flex h-8 items-center justify-between border-b-brut border-ink px-4" style={{ backgroundColor: channel.accent_color }}>
          <span className="font-mono-code text-[10px] font-bold uppercase tracking-[0.12em] text-ink/70">
            {channel.platform === "insta" ? "Instagram channel" : "YouTube channel"}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex items-start gap-3 sm:gap-4">
            <a
              href={channel.profile_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${channel.name} profile on ${channel.platform === "insta" ? "Instagram" : "YouTube"}`}
              className="shrink-0 rounded-full transition-transform duration-100 hover:-translate-y-0.5 hover:rotate-[-3deg]"
            >
              <ChannelAvatar
                name={channel.name}
                avatarUrl={channel.avatar_url}
                accent={channel.accent_color}
                size="lg"
                className="border-[3px]"
              />
            </a>

            <div className="min-w-0 flex-1 pt-0.5">
              <PlatformPill platform={channel.platform} />
              <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <h2 className="text-xl font-black leading-tight tracking-[-0.03em] sm:text-2xl">{channel.name}</h2>
                <VerifiedSeal />
              </div>
              <a
                href={channel.profile_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block font-mono-code text-xs font-bold text-ink/65 underline-offset-2 hover:text-ink hover:underline"
              >
                {channel.handle}
              </a>
            </div>
          </div>

          {channel.bio ? (
            <p className="mt-3 min-h-[2.4rem] text-sm font-medium leading-snug text-ink/85">{channel.bio}</p>
          ) : (
            <p className="mt-3 min-h-[2.4rem] text-sm font-medium italic leading-snug text-ink/50">
              {videoCount > 0
                ? `${videoCount} published ${videoCount === 1 ? "video" : "videos"} from ${channel.handle}.`
                : `Videos coming soon · Follow ${channel.handle} on ${channel.platform === "insta" ? "Instagram" : "YouTube"}.`}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-lg border-2 border-ink bg-lime px-2.5 py-1 text-[10px] font-black uppercase leading-none tracking-wide">
              {channel.step1_label || "STEP 1: SCRIPT"}
            </span>
            <span className="inline-flex items-center rounded-lg border-2 border-ink bg-sun px-2.5 py-1 text-[10px] font-black uppercase leading-none tracking-wide">
              {channel.step2_label || "STEP 2: SKILL"}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink bg-paper px-2.5 py-1 text-[11px] font-black uppercase leading-none">
              <PlayCircle className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
              {videoCount} {videoCount === 1 ? "video" : "videos"}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wide text-ink/55">
              {resourceCount} {resourceCount === 1 ? "resource" : "resources"}
            </span>
          </div>

          <div className="mt-4 flex-1" />

          <Link
            href={`/channel/${channel.slug}`}
            className="brut-btn relative z-10 w-full whitespace-nowrap bg-sun py-3 text-base"
          >
            Open
            <ArrowRight className="h-5 w-5 transition-transform duration-100 group-hover:translate-x-1" strokeWidth={3} aria-hidden="true" />
          </Link>
        </div>
      </article>
    </div>
  );
}
