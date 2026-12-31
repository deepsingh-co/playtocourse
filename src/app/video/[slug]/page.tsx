import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock3, ExternalLink } from "lucide-react";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { PlatformIcon, PlatformPill, VerifiedSeal } from "@/components/PlatformBadges";
import { ResourceHub } from "@/components/ResourceHub";
import { ScriptCard } from "@/components/ScriptCard";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { VideoEmbed } from "@/components/VideoEmbed";
import { getAllChannelsWithVideos, getVideoBySlug } from "@/lib/data";
import { excerptFromScript, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

interface VideoPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: VideoPageProps): Promise<Metadata> {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);
  if (!video) return { title: "Video not found" };
  const description =
    excerptFromScript(video.blog_script, 158) ||
    `Watch ${video.title} and access attached resources on Play To Course.`;
  return {
    title: `${video.title} — Video & Resources`,
    description,
    alternates: { canonical: `/video/${video.slug}` },
    openGraph: {
      title: `${video.title} · Play To Course`,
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

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader activeTab={channel.platform} instaCount={instaCount} youtubeCount={youtubeCount} />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-10 pt-5 sm:px-6 lg:px-8 lg:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/channel/${channel.slug}`} className="brut-btn brut-btn-sm bg-sun">
            <ArrowLeft className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            Back to {channel.handle}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={video.video_url}
              target="_blank"
              rel="noopener noreferrer"
              className="brut-pill bg-paper hover:bg-lime"
            >
              <PlatformIcon platform={channel.platform} className="h-3 w-3" />
              Watch on {platformName}
              <ExternalLink className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Clean unified card: Left Live Video | Right Title + Exact Description + Copy | Bottom Resources Bar */}
        <article className="brut-card-lg mt-6 overflow-hidden">
          <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-start lg:gap-7">
            {/* Left: Live Embedded Video */}
            <section aria-label="Video player">
              <div className="overflow-hidden rounded-2xl border-brut border-ink bg-paper shadow-brut-sm">
                <div className="window-chrome bg-coral">
                  <span className="window-dot bg-paper" />
                  <span className="window-dot bg-sun" />
                  <span className="window-dot bg-sky" />
                  <span className="ml-2 flex items-center gap-1.5 truncate text-[11px] font-black uppercase tracking-wide">
                    <PlatformIcon platform={channel.platform} className="h-3.5 w-3.5" />
                    {platformName} · {channel.handle}
                  </span>
                </div>
                <div className="paper-grid p-3 sm:p-4">
                  <VideoEmbed videoUrl={video.video_url} embedType={video.embed_type} title={video.title} />
                </div>
              </div>
            </section>

            {/* Right: Real Video Title + Exact Description + Copy */}
            <section className="flex min-w-0 flex-col gap-4" aria-labelledby="video-title">
              <div className="flex flex-wrap items-center gap-2">
                <PlatformPill platform={channel.platform} />
                <span className="brut-pill bg-paper">
                  <Clock3 className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                  {formatDate(video.created_at) || "Published"}
                </span>
              </div>

              <h1 id="video-title" className="text-2xl font-black leading-[1.08] tracking-[-0.03em] sm:text-3xl lg:text-4xl">
                {video.title}
              </h1>

              <Link
                href={`/channel/${channel.slug}`}
                className="inline-flex w-fit items-center gap-2 rounded-xl border-2 border-ink bg-white px-3 py-1.5 font-black text-ink shadow-brut-sm hover:bg-sun"
              >
                <ChannelAvatar name={channel.name} avatarUrl={channel.avatar_url} accent={channel.accent_color} size="sm" />
                <span>{channel.name}</span>
                <VerifiedSeal />
                <span className="font-mono-code text-xs font-bold text-ink/60">{channel.handle}</span>
              </Link>

              <ScriptCard script={video.blog_script} title="Video Description" />
            </section>
          </div>

          {/* Bottom: Clear RESOURCES FOR THIS VIDEO bar */}
          <div id="resources" className="scroll-mt-24">
            <ResourceHub resources={video.resources} layout="bar" />
          </div>
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
