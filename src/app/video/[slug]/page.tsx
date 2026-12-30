import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock3, Sparkles } from "lucide-react";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { PlatformIcon, PlatformPill, VerifiedSeal } from "@/components/PlatformBadges";
import { ResourceHub } from "@/components/ResourceHub";
import { ScriptCard } from "@/components/ScriptCard";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { VideoEmbed } from "@/components/VideoEmbed";
import { getAllChannelsWithVideos, getVideoBySlug } from "@/lib/data";
import { excerptFromScript, timeAgo } from "@/lib/format";

export const dynamic = "force-dynamic";

interface VideoPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: VideoPageProps): Promise<Metadata> {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);
  if (!video) return { title: "Video not found" };
  const description = excerptFromScript(video.blog_script, 158);
  return {
    title: `${video.title} — Script & Resources`,
    description,
    alternates: { canonical: `/video/${video.slug}` },
    openGraph: {
      title: `${video.title} · Play To Code`,
      description,
      url: `/video/${video.slug}`,
      type: "article",
    },
  };
}

export default async function VideoPage({ params }: VideoPageProps) {
  const { slug } = await params;
  const [video, allChannels] = await Promise.all([getVideoBySlug(slug), getAllChannelsWithVideos()]);
  if (!video) notFound();

  const { channel } = video;
  const instaCount = allChannels.filter((c) => c.platform === "insta").length;
  const youtubeCount = allChannels.filter((c) => c.platform === "youtube").length;
  const platformName = channel.platform === "insta" ? "Instagram" : "YouTube";
  const resourceCount = video.resources.length;
  const excerpt = excerptFromScript(video.blog_script, 230);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader activeTab={channel.platform} instaCount={instaCount} youtubeCount={youtubeCount} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-8 pt-5 sm:px-6 sm:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/channel/${channel.slug}`} className="brut-btn brut-btn-sm bg-sun">
            <ArrowLeft className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            Back to {channel.handle}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="brut-pill hidden bg-sky shadow-brut-sm sm:inline-flex">Video Post · Dynamic Resources</span>
            <a href={channel.profile_url} target="_blank" rel="noopener noreferrer" className="brut-pill bg-paper">
              <PlatformIcon platform={channel.platform} className="h-3 w-3" />
              {platformName}
            </a>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:items-start lg:gap-7">
          {/* Left column: player + post info */}
          <div className="flex min-w-0 flex-col gap-5">
            <section className="brut-card overflow-hidden" aria-label="Video player">
              <div className="window-chrome bg-coral">
                <span className="window-dot bg-paper" />
                <span className="window-dot bg-sun" />
                <span className="window-dot bg-sky" />
                <span className="ml-2 flex items-center gap-1.5 truncate text-[11px] font-black uppercase tracking-wide">
                  <PlatformIcon platform={channel.platform} className="h-3.5 w-3.5" />
                  Video Player · @{channel.handle.replace(/^@+/, "")}
                </span>
              </div>
              <div className="paper-grid p-3 sm:p-4">
                <VideoEmbed videoUrl={video.video_url} embedType={video.embed_type} title={video.title} />
              </div>
            </section>

            <section className="px-0.5" aria-labelledby="video-title">
              <div className="flex flex-wrap items-center gap-2">
                <span className="brut-pill bg-lime">{channel.step1_label || "STEP 1: SCRIPT"}</span>
                <span className="brut-pill bg-sun">{channel.step2_label || "STEP 2: SKILL"}</span>
                {channel.badge ? (
                  <span className="brut-pill bg-paper">
                    <Sparkles className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                    {channel.badge}
                  </span>
                ) : null}
              </div>

              <h1 id="video-title" className="mt-3 text-[26px] font-black leading-[1.05] tracking-[-0.035em] sm:text-4xl">
                {video.title}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-ink/70">
                <Link
                  href={`/channel/${channel.slug}`}
                  className="inline-flex items-center gap-2 font-black text-ink hover:underline hover:decoration-2 hover:underline-offset-2"
                >
                  <ChannelAvatar name={channel.name} avatarUrl={channel.avatar_url} accent={channel.accent_color} size="sm" />
                  {channel.name}
                  <VerifiedSeal />
                </Link>
                <span className="font-mono-code text-xs font-bold text-ink/60">{channel.handle}</span>
                <span className="hidden h-1 w-1 rounded-full bg-ink/40 sm:inline-block" />
                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide">
                  <Clock3 className="h-3.5 w-3.5" strokeWidth={2.8} aria-hidden="true" />
                  Posted {timeAgo(video.created_at)}
                </span>
                <span className="hidden h-1 w-1 rounded-full bg-ink/40 sm:inline-block" />
                <span className="text-xs font-bold uppercase tracking-wide">
                  {resourceCount} {resourceCount === 1 ? "resource" : "resources"} attached
                </span>
              </div>

              {excerpt ? (
                <p className="mt-4 text-[15px] font-medium leading-relaxed text-ink/85 sm:text-base">{excerpt}</p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <PlatformPill platform={channel.platform} />
                <span className="brut-pill bg-paper normal-case tracking-normal">Script, prompt, links &amp; skills in one place</span>
              </div>
            </section>
          </div>

          {/* Right column: script + dynamic resource hub */}
          <div className="flex min-w-0 flex-col gap-5">
            <ScriptCard script={video.blog_script} />
            <ResourceHub resources={video.resources} />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
