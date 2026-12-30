import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Sparkles, Star } from "lucide-react";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { PlatformIcon, PlatformPill, VerifiedSeal } from "@/components/PlatformBadges";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Sticker } from "@/components/Sticker";
import { VideoCard } from "@/components/VideoCard";
import { getAllChannelsWithVideos, getChannelBySlug } from "@/lib/data";

export const dynamic = "force-dynamic";

interface ChannelPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ChannelPageProps): Promise<Metadata> {
  const { slug } = await params;
  const channel = await getChannelBySlug(slug);
  if (!channel) return { title: "Channel not found" };
  return {
    title: `${channel.name} (${channel.handle}) — Scripts & Skills`,
    description: channel.bio,
    alternates: { canonical: `/channel/${channel.slug}` },
    openGraph: {
      title: `${channel.name} (${channel.handle}) · Play To Code`,
      description: channel.bio,
      url: `/channel/${channel.slug}`,
      type: "profile",
    },
  };
}

export default async function ChannelPage({ params }: ChannelPageProps) {
  const { slug } = await params;
  const [channel, allChannels] = await Promise.all([getChannelBySlug(slug), getAllChannelsWithVideos()]);
  if (!channel) notFound();

  const instaCount = allChannels.filter((c) => c.platform === "insta").length;
  const youtubeCount = allChannels.filter((c) => c.platform === "youtube").length;
  const videoCount = channel.videos.length;
  const resourceCount = channel.videos.reduce((sum, video) => sum + video.resources.length, 0);
  const platformName = channel.platform === "insta" ? "Instagram" : "YouTube";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader activeTab={channel.platform} instaCount={instaCount} youtubeCount={youtubeCount} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-6 pt-5 sm:px-6 sm:pt-7">
        {/* Page 3 top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/?tab=${channel.platform}`} className="brut-btn brut-btn-sm bg-sun">
            <ArrowLeft className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            Back to Channels
          </Link>
          <span className="brut-pill order-last w-full justify-center border-brut border-ink bg-sky px-4 py-2 text-xs shadow-brut-sm sm:order-none sm:w-auto">
            Channel Detail · {channel.handle}
          </span>
          <a href={channel.profile_url} target="_blank" rel="noopener noreferrer" className="brut-btn brut-btn-sm bg-coral">
            Visit {channel.handle}
            <ArrowUpRight className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
          </a>
        </div>

        {/* Channel Hero Banner */}
        <section className="brut-card-lg relative mt-6 overflow-hidden" aria-labelledby="channel-name">
          <div
            className="flex items-center justify-between gap-2 border-b-brut border-ink px-4 py-2.5 sm:px-5"
            style={{ backgroundColor: channel.accent_color }}
          >
            <p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wide sm:text-xs">
              <PlatformIcon platform={channel.platform} className="h-4 w-4" />
              Channel Profile · {channel.handle}
            </p>
            <span className="flex items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-widest text-ink/60">
              <span className="window-dot bg-paper" />
              <span className="window-dot bg-paper" />
              <span className="window-dot bg-paper" />
            </span>
          </div>

          <div className="relative p-4 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
              <ChannelAvatar
                name={channel.name}
                avatarUrl={channel.avatar_url}
                accent={channel.accent_color}
                size="xl"
                className="mx-auto sm:mx-0"
              />

              <div className="min-w-0 flex-1 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <PlatformPill platform={channel.platform} />
                  <span className="font-mono-code text-[11px] font-bold uppercase tracking-wide text-ink/55">
                    {platformName} creator
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <h1 id="channel-name" className="text-3xl font-black leading-none tracking-[-0.04em] sm:text-4xl">
                    {channel.name}
                  </h1>
                  <VerifiedSeal className="h-6 w-6" />
                  <span className="font-mono-code text-sm font-bold text-ink/65 sm:text-base">{channel.handle}</span>
                </div>
                <p className="mx-auto mt-3 max-w-2xl text-sm font-medium leading-relaxed text-ink/85 sm:mx-0 sm:text-base">
                  {channel.bio}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border-brut border-ink bg-sun px-3 py-1.5 text-xs font-black uppercase leading-none shadow-brut-sm sm:text-sm">
                    <Star className="h-4 w-4 fill-ink" strokeWidth={2.4} aria-hidden="true" />
                    {videoCount} {videoCount === 1 ? "Video" : "Videos"} · {resourceCount} Resource {resourceCount === 1 ? "Pack" : "Packs"}
                  </span>
                  <span className="brut-pill bg-lime">
                    <Sparkles className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                    Step 1: Script · Step 2: Skill
                  </span>
                </div>
              </div>

              <div className="hidden shrink-0 items-center gap-2 self-center xl:flex">
                <Sticker color="#FFE14D" rotate={-6}>
                  Top Creator
                </Sticker>
                <Sticker color="#B8F836" rotate={5}>
                  {channel.badge || "ACTIVE"}
                </Sticker>
              </div>
            </div>
          </div>
        </section>

        {/* Videos & resources */}
        <section className="mt-9" aria-labelledby="videos-heading">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="videos-heading" className="text-xl font-black uppercase tracking-tight sm:text-2xl">
              Videos &amp; Resources ({videoCount})
            </h2>
            <span className="brut-pill bg-paper">Recent uploads</span>
          </div>

          {videoCount > 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {channel.videos.map((video) => (
                <VideoCard key={video.id} video={video} channel={channel} />
              ))}
            </div>
          ) : (
            <div className="brut-card mt-5 px-5 py-12 text-center">
              <p className="text-xl font-black uppercase">No videos published yet</p>
              <p className="mx-auto mt-2 max-w-md text-sm font-medium text-ink/65">
                {channel.name} has not published any scripts or resources on Play To Code yet. Check back soon.
              </p>
              <Link href={`/?tab=${channel.platform}`} className="brut-btn mt-5 bg-sun px-5 py-2.5">
                <ArrowLeft className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Browse other channels
              </Link>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
