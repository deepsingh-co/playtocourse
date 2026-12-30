"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpenText, Download, FileText, Search, SearchX, Sparkles, X } from "lucide-react";
import { BlogCard } from "@/components/BlogCard";
import { ChannelCard } from "@/components/ChannelCard";
import { ResourceBadges } from "@/components/PlatformBadges";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Sticker } from "@/components/Sticker";
import { cn } from "@/lib/format";
import type { BlogCardData, ChannelWithVideos, Platform } from "@/lib/types";

const tabBase =
  "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-sm font-black leading-none tracking-tight transition-all duration-100 sm:flex-none sm:px-6 sm:py-2";

const STEPS = [
  {
    title: "Open a creator video",
    desc: "Pick a real channel on Instagram or YouTube.",
    bg: "bg-sun",
    icon: Sparkles,
  },
  {
    title: "Read the blog guide",
    desc: "The full explanation in clean, scannable sections.",
    bg: "bg-sky",
    icon: BookOpenText,
  },
  {
    title: "Grab every resource",
    desc: "Prompts, PDFs, links, images and .md skills.",
    bg: "bg-lime",
    icon: Download,
  },
];

const RESOURCE_SAMPLE = [{ type: "link" }, { type: "pdf" }, { type: "image" }, { type: "prompt" }, { type: "skill" }] as const;

export function HomeExplorer({
  channels,
  latestPosts,
  initialTab,
  initialQuery,
}: {
  channels: ChannelWithVideos[];
  latestPosts: BlogCardData[];
  initialTab: Platform;
  initialQuery: string;
}) {
  const [tab, setTab] = useState<Platform>(initialTab);
  const [query, setQuery] = useState(initialQuery);

  const counts = useMemo(
    () => ({
      insta: channels.filter((c) => c.platform === "insta").length,
      youtube: channels.filter((c) => c.platform === "youtube").length,
      guides: channels.reduce((sum, c) => sum + c.videos.length, 0),
    }),
    [channels],
  );

  function syncUrl(nextTab: Platform, nextQuery: string) {
    const params = new URLSearchParams();
    if (nextTab === "youtube") params.set("tab", "youtube");
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/?${qs}` : "/");
  }

  function pickTab(next: Platform) {
    setTab(next);
    syncUrl(next, query);
  }

  function updateQuery(next: string) {
    setQuery(next);
    syncUrl(tab, next);
  }

  const platformChannels = useMemo(() => channels.filter((c) => c.platform === tab), [channels, tab]);
  const trimmed = query.trim().toLowerCase();

  const filtered = useMemo(() => {
    if (!trimmed) return platformChannels;
    const terms = trimmed.split(/\s+/).filter(Boolean);
    return platformChannels.filter((channel) => {
      const haystack = [
        channel.name,
        channel.handle,
        channel.bio,
        channel.badge,
        channel.step1_label,
        channel.step2_label,
        ...channel.videos.flatMap((video) => [
          video.title,
          video.excerpt,
          video.blog_content,
          ...video.resources.flatMap((resource) => [resource.label, resource.content ?? "", resource.file_name ?? ""]),
        ]),
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [platformChannels, trimmed]);

  const isInsta = tab === "insta";
  const otherLabel = isInsta ? "YouTube" : "Instagram";
  const otherCount = isInsta ? counts.youtube : counts.insta;
  const placeholder = "Search creators, guides or topics...";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-4 pt-6 sm:px-6 sm:pt-9">
        {/* Hero */}
        <section aria-labelledby="hero-heading" className="relative">
          <div className="brut-card-lg overflow-hidden">
            <div className="window-chrome bg-ink text-paper">
              <span className="window-dot bg-coral" />
              <span className="window-dot bg-sun" />
              <span className="window-dot bg-lime" />
              <span className="ml-2 truncate font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-paper/80 sm:text-[11px]">
                play-to-course · creator blogs &amp; resources
              </span>
            </div>

            <div className="grid gap-7 p-4 sm:p-7 lg:grid-cols-[minmax(0,1.18fr)_minmax(0,0.92fr)] lg:items-center lg:gap-10 lg:p-9">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="brut-pill bg-lime">Real creator videos → blog guides</span>
                  <span className="brut-pill bg-paper">Free · No login</span>
                </div>

                <h1
                  id="hero-heading"
                  className="mt-4 text-[30px] font-black leading-[0.98] tracking-[-0.045em] min-[380px]:text-[34px] sm:text-5xl lg:text-[54px]"
                >
                  Watch the video.
                  <br />
                  <span className="relative inline-block">
                    <span className="relative z-10">Read the guide.</span>
                    <span
                      className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 rounded-sm bg-sun sm:h-4"
                      aria-hidden="true"
                    />
                  </span>
                  <br />
                  Grab the resources.
                </h1>

                <p className="mt-4 max-w-xl text-sm font-medium leading-relaxed text-ink/75 sm:text-base">
                  Play To Course turns Instagram reels and YouTube videos from creators you follow into in-depth blog
                  guides — with the prompts, PDFs, images, links and{" "}
                  <span className="font-mono-code text-[0.9em] font-bold">.md</span> skills attached in one place.
                </p>

                <div className="mt-5 flex flex-col gap-2.5 min-[420px]:flex-row min-[420px]:flex-wrap">
                  <a href="#channels" className="brut-btn bg-lime px-5 py-3">
                    Browse channels
                  </a>
                  <Link href="/blog" className="brut-btn bg-sun px-5 py-3">
                    <BookOpenText className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    Read the blog
                  </Link>
                  <Link href="/tools/video-downloader" className="brut-btn bg-paper px-5 py-3">
                    <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    Video Downloader
                  </Link>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-bold uppercase tracking-wide text-ink/55">
                  <span>{counts.guides} guides published</span>
                  <span aria-hidden="true">·</span>
                  <span>{counts.insta} Instagram channels</span>
                  <span aria-hidden="true">·</span>
                  <span>{counts.youtube} YouTube channels</span>
                </div>
              </div>

              {/* How it works card */}
              <div className="relative mx-auto w-full max-w-md lg:max-w-none">
                <div className="rounded-2xl border-brut border-ink bg-white p-3 shadow-brut sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono-code text-[10px] font-bold uppercase tracking-[0.14em] text-ink/55">
                      How Play To Course works
                    </p>
                    <span className="brut-pill bg-coral">3 steps</span>
                  </div>
                  <ol className="mt-3 space-y-2.5">
                    {STEPS.map((step, index) => {
                      const Icon = step.icon;
                      return (
                        <li
                          key={step.title}
                          className={cn(
                            "flex items-center gap-3 rounded-xl border-2 border-ink p-2.5 shadow-brut-sm",
                            step.bg,
                          )}
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-paper font-mono-code text-sm font-black">
                            {index + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-black uppercase leading-tight tracking-tight">
                              {step.title}
                            </span>
                            <span className="mt-0.5 block text-xs font-semibold leading-snug text-ink/70">
                              {step.desc}
                            </span>
                          </span>
                          <Icon className="h-5 w-5 shrink-0" strokeWidth={2.6} aria-hidden="true" />
                        </li>
                      );
                    })}
                  </ol>
                  <div className="mt-3 border-t-2 border-dashed border-ink/20 pt-3">
                    <p className="text-[10px] font-black uppercase tracking-[0.12em] text-ink/50">
                      5 resource types on every guide
                    </p>
                    <ResourceBadges resources={RESOURCE_SAMPLE.map((r) => ({ type: r.type }))} className="mt-2" />
                  </div>
                </div>
                <Sticker
                  color="#FFE14D"
                  rotate={7}
                  className="absolute -right-2 -top-5 z-10 hidden min-h-[40px] px-4 text-[9px] sm:inline-flex"
                >
                  NEW TOOL ↓
                </Sticker>
              </div>
            </div>
          </div>
        </section>

        {/* Latest guides */}
        {latestPosts.length > 0 ? (
          <section className="mt-12" aria-labelledby="latest-guides-heading">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-mono-code text-[10px] font-black uppercase tracking-[0.16em] text-ink/50">
                  Fresh from the blog
                </p>
                <h2
                  id="latest-guides-heading"
                  className="mt-1 text-2xl font-black uppercase leading-none tracking-[-0.035em] sm:text-3xl"
                >
                  Latest Guides
                </h2>
              </div>
              <Link href="/blog" className="brut-btn brut-btn-sm bg-paper px-3.5 py-2 text-[11px]">
                View all guides
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {latestPosts.map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          </section>
        ) : null}

        {/* Channels */}
        <section
          id="channels"
          className={cn("scroll-mt-24", latestPosts.length > 0 ? "mt-14" : "mt-12")}
          aria-labelledby="channels-heading"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h2
                  id="channels-heading"
                  className="text-[26px] font-black uppercase leading-none tracking-[-0.035em] sm:text-4xl"
                >
                  Creator Channels
                </h2>
                <Sticker color="#FFE14D" rotate={-3} className="min-h-[44px] px-6 text-[10px] sm:text-[11px]">
                  {channels.length} Connected
                </Sticker>
              </div>
              <p className="mt-2.5 max-w-2xl text-sm font-medium text-ink/75 sm:text-base">
                Pick a platform, find a creator you follow and open any video to read the full blog guide and grab every
                attached resource.
              </p>
            </div>

            <div className="w-full lg:w-[340px]">
              <label htmlFor="channel-search" className="sr-only">
                {placeholder}
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/55"
                  strokeWidth={2.8}
                  aria-hidden="true"
                />
                <input
                  id="channel-search"
                  type="search"
                  value={query}
                  onChange={(event) => updateQuery(event.target.value)}
                  placeholder={placeholder}
                  className="w-full rounded-xl border-brut border-ink bg-white py-2.5 pl-9 pr-10 text-sm font-semibold text-ink shadow-brut-sm outline-none placeholder:font-medium placeholder:text-ink/40 focus:shadow-brut [&::-webkit-search-cancel-button]:hidden"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => updateQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-ink bg-sun transition-transform hover:-translate-y-[calc(50%+1px)]"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex w-full items-center gap-1 rounded-full border-brut border-ink bg-paper p-1 shadow-brut sm:w-auto"
              role="tablist"
              aria-label="Choose platform"
            >
              <button
                type="button"
                role="tab"
                aria-selected={isInsta}
                onClick={() => pickTab("insta")}
                className={cn(tabBase, isInsta ? "border-ink bg-lime shadow-brut-sm" : "border-transparent hover:bg-white")}
              >
                Insta ({counts.insta})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isInsta}
                onClick={() => pickTab("youtube")}
                className={cn(tabBase, !isInsta ? "border-ink bg-coral shadow-brut-sm" : "border-transparent hover:bg-white")}
              >
                YouTube ({counts.youtube})
              </button>
            </div>
            {trimmed ? (
              <span className="brut-pill bg-lime" aria-live="polite">
                {filtered.length} {filtered.length === 1 ? "match" : "matches"} for “{query.trim()}”
              </span>
            ) : null}
          </div>

          {filtered.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2 lg:gap-x-8 lg:gap-y-9">
              {filtered.map((channel) => (
                <ChannelCard key={channel.id} channel={channel} />
              ))}
            </div>
          ) : trimmed ? (
            <div className="brut-card mt-6 flex flex-col items-center justify-center px-5 py-12 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-brut border-ink bg-coral shadow-brut">
                <SearchX className="h-8 w-8" strokeWidth={2.6} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-2xl font-black uppercase tracking-tight">No matches found</h3>
              <p className="mt-2 max-w-md text-sm font-medium text-ink/70">
                Nothing on {isInsta ? "Instagram" : "YouTube"} matched “{query.trim()}”. Try a creator name, handle, video
                title or topic like “prompt”, “AI” or “design”.
              </p>
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button type="button" onClick={() => updateQuery("")} className="brut-btn bg-sun px-5 py-2.5">
                  Clear search
                </button>
                {otherCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => pickTab(isInsta ? "youtube" : "insta")}
                    className="brut-btn bg-paper px-5 py-2.5"
                  >
                    Explore {otherLabel}
                  </button>
                ) : null}
              </div>
            </div>
          ) : platformChannels.length === 0 ? (
            <div className="brut-card mt-6 overflow-hidden">
              <div className="window-chrome bg-paper">
                <span className="window-dot bg-coral" />
                <span className="window-dot bg-sun" />
                <span className="window-dot bg-lime" />
                <span className="ml-2 font-mono-code text-[10px] font-bold uppercase tracking-wider text-ink/55">
                  channels.list · {isInsta ? "instagram" : "youtube"}
                </span>
              </div>
              <div className="flex flex-col items-center px-5 py-12 text-center">
                <span className="flex h-16 w-16 rotate-[-4deg] items-center justify-center rounded-2xl border-brut border-ink bg-sky shadow-brut">
                  <FileText className="h-8 w-8" strokeWidth={2.5} aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-2xl font-black uppercase tracking-tight">
                  {channels.length === 0
                    ? "No channels connected yet"
                    : `No ${isInsta ? "Instagram" : "YouTube"} channels yet`}
                </h3>
                <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-ink/70">
                  {channels.length === 0
                    ? "Real creator channels are added here with their live videos, blog guides and resources. Know a creator who deserves a full breakdown? Send us their handle."
                    : `The ${otherLabel} tab already has creators — or suggest a ${isInsta ? "Instagram" : "YouTube"} creator to feature next.`}
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                  {otherCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => pickTab(isInsta ? "youtube" : "insta")}
                      className="brut-btn bg-sun px-5 py-2.5"
                    >
                      Explore {otherLabel} ({otherCount})
                    </button>
                  ) : null}
                  <Link href="/contact" className="brut-btn bg-lime px-5 py-2.5">
                    Suggest a creator
                  </Link>
                  <Link href="/tools/video-downloader" className="brut-btn bg-paper px-5 py-2.5">
                    <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    Try the downloader
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* Downloader promo */}
        <section className="mt-14" aria-labelledby="tool-cta-heading">
          <div className="brut-card-lg overflow-hidden bg-ink text-paper">
            <div className="grid gap-5 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="min-w-0">
                <span className="brut-pill bg-lime text-ink">Free tool</span>
                <h2
                  id="tool-cta-heading"
                  className="mt-3 text-2xl font-black uppercase leading-[1.02] tracking-tight sm:text-3xl"
                >
                  Save videos &amp; thumbnails offline
                </h2>
                <p className="mt-2.5 max-w-xl text-sm font-medium leading-relaxed text-paper/75">
                  Paste any YouTube or Instagram video or reel link to grab the video file and its original thumbnail —
                  no app install and no login needed.
                </p>
              </div>
              <Link
                href="/tools/video-downloader"
                className="brut-btn bg-lime px-5 py-3 text-sm text-ink md:justify-self-end"
              >
                <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Open Video Downloader
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
