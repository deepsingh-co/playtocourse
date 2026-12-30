import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BookOpenText, Sparkles, Star } from "lucide-react";
import { ChannelAvatar } from "@/components/ChannelAvatar";
import { JsonLd } from "@/components/JsonLd";
import { PlatformIcon, PlatformPill, VerifiedSeal } from "@/components/PlatformBadges";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Sticker } from "@/components/Sticker";
import { VideoCard } from "@/components/VideoCard";
import { SITE_NAME, getSiteUrl } from "@/lib/config";
import { getChannelBySlug } from "@/lib/data";
import { channelJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

interface ChannelPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ChannelPageProps): Promise<Metadata> {
  const { slug } = await params;
  const channel = await getChannelBySlug(slug);
  if (!channel) return { title: "Channel not found", robots: { index: false, follow: true } };
  const platformName = channel.platform === "insta" ? "Instagram" : "YouTube";
  const count = channel.videos.length;
  const description = `${channel.bio} Explore ${count} ${count === 1 ? "guide" : "guides"} from ${channel.name} (${channel.handle}) on ${platformName} — blog breakdowns with prompts, PDFs, links, images and downloadable skills.`.slice(
    0,
    300,
  );
  const canonical = `/channel/${channel.slug}`;
  return {
    title: `${channel.name} (${channel.handle}) — Guides & Resources`,
    description,
    alternates: { canonical },
    openGraph: {
      type: "profile",
      title: `${channel.name} (${channel.handle}) | ${SITE_NAME}`,
      description,
      url: canonical,
      siteName: SITE_NAME,
      images: [{ url: channel.avatar_url || "/og.png", alt: `${channel.name} on ${SITE_NAME}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${channel.name} (${channel.handle}) | ${SITE_NAME}`,
      description,
      images: [channel.avatar_url || "/og.png"],
    },
  };
}

export default async function ChannelPage({ params }: ChannelPageProps) {
  const { slug } = await params;
  const channel = await getChannelBySlug(slug);
  if (!channel) notFound();

  const videoCount = channel.videos.length;
  const resourceCount = channel.videos.reduce((sum, video) => sum + video.resources.length, 0);
  const platformName = channel.platform === "insta" ? "Instagram" : "YouTube";

  return (
    <div className="flex min-h-screen flex-col">
      <JsonLd data={channelJsonLd(channel, channel.videos)} />
      <SiteHeader />

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-6 pt-5 sm:px-6 sm:pt-7">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wide">
          <Link href="/" className="brut-pill bg-paper transition-colors hover:bg-sun">
            Home
          </Link>
          <span aria-hidden="true" className="text-ink/40">
            /
          </span>
          <Link
            href={`/?tab=${channel.platform}`}
            className="brut-pill bg-paper transition-colors hover:bg-sun"
          >
            {platformName} channels
          </Link>
          <span aria-hidden="true" className="text-ink/40">
            /
          </span>
          <span className="brut-pill bg-sky" aria-current="page">
            {channel.handle}
          </span>
        </nav>

        {/* Channel Hero Banner */}
        <section className="brut-card-lg relative mt-4 overflow-hidden" aria-labelledby="channel-name">
          <div
            className="flex items-center justify-between gap-2 border-b-brut border-ink px-4 py-2.5 sm:px-5"
            style={{ backgroundColor: channel.accent_color }}
          >
            <p className="flex min-w-0 items-center gap-2 text-[11px] font-black uppercase tracking-wide sm:text-xs">
              <PlatformIcon platform={channel.platform} className="h-4 w-4 shrink-0" />
              <span className="truncate">Channel Profile · {channel.handle}</span>
            </p>
            <span className="flex shrink-0 items-center gap-1.5 font-mono-code text-[10px] font-bold uppercase tracking-widest text-ink/60">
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
                    {videoCount} {videoCount === 1 ? "Guide" : "Guides"} · {resourceCount} Resource
                    {resourceCount === 1 ? "" : "s"}
                  </span>
                  <span className="brut-pill bg-lime">
                    <Sparkles className="h-3 w-3" strokeWidth={2.8} aria-hidden="true" />
                    {channel.step1_label || "STEP 1: BLOG"} · {channel.step2_label || "STEP 2: RESOURCES"}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <a
                    href={channel.profile_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="brut-btn brut-btn-sm bg-coral"
                  >
                    Visit {channel.handle} on {platformName}
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  </a>
                  <Link href={`/?tab=${channel.platform}`} className="brut-btn brut-btn-sm bg-paper">
                    <ArrowLeft className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                    All {platformName} channels
                  </Link>
                </div>
              </div>

              <div className="hidden shrink-0 items-center gap-2 self-center xl:flex">
                <Sticker color="#FFE14D" rotate={-6}>
                  {channel.handle}
                </Sticker>
                <Sticker color="#B8F836" rotate={5}>
                  {channel.badge || "ACTIVE"}
                </Sticker>
              </div>
            </div>
          </div>
        </section>

        {/* Guides & resources */}
        <section className="mt-9" aria-labelledby="guides-heading">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="guides-heading" className="text-xl font-black uppercase tracking-tight sm:text-2xl">
              Guides &amp; Resources ({videoCount})
            </h2>
            <span className="brut-pill bg-paper">Newest first</span>
          </div>

          {videoCount > 0 ? (
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {channel.videos.map((video) => (
                <VideoCard key={video.id} video={video} channel={channel} />
              ))}
            </div>
          ) : (
            <div className="brut-card mt-5 px-5 py-12 text-center">
              <span className="mx-auto flex h-14 w-14 rotate-[-4deg] items-center justify-center rounded-2xl border-brut border-ink bg-sky shadow-brut">
                <BookOpenText className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <p className="mt-4 text-xl font-black uppercase">No guides published yet</p>
              <p className="mx-auto mt-2 max-w-md text-sm font-medium text-ink/65">
                {channel.name} does not have any blog guides or resources on {SITE_NAME} yet. Check back soon — or explore
                other creators in the meantime.
              </p>
              <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
                <Link href={`/?tab=${channel.platform}`} className="brut-btn bg-sun px-5 py-2.5">
                  <ArrowLeft className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                  Browse other channels
                </Link>
                <Link href="/blog" className="brut-btn bg-paper px-5 py-2.5">
                  Read the blog
                </Link>
              </div>
            </div>
          )}
        </section>

        <p className="mt-8 font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-ink/40">
          {SITE_NAME} · {getSiteUrl().replace(/^https?:\/\//, "")}/channel/{channel.slug}
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}
