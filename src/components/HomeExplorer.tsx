"use client";

import { useMemo, useState } from "react";
import { SearchX, X } from "lucide-react";
import { ChannelCard } from "@/components/ChannelCard";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { Sticker } from "@/components/Sticker";
import type { ChannelWithVideos, Platform } from "@/lib/types";

export function HomeExplorer({
  channels,
  initialTab,
  initialQuery,
}: {
  channels: ChannelWithVideos[];
  initialTab: Platform;
  initialQuery: string;
}) {
  const [tab, setTab] = useState<Platform>(initialTab);
  const [query, setQuery] = useState(initialQuery);

  const counts = useMemo(
    () => ({
      insta: channels.filter((c) => c.platform === "insta").length,
      youtube: channels.filter((c) => c.platform === "youtube").length,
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
          video.blog_script,
          ...video.resources.flatMap((resource) => [resource.label, resource.content ?? "", resource.file_name ?? ""]),
        ]),
      ]
        .join(" ")
        .toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }, [platformChannels, trimmed]);

  const isInsta = tab === "insta";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        activeTab={tab}
        instaCount={counts.insta}
        youtubeCount={counts.youtube}
        query={query}
        onQueryChange={updateQuery}
        onTabChange={pickTab}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-6 pt-7 sm:px-6 lg:px-8 lg:pt-10">
        <section aria-labelledby="channels-heading">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 id="channels-heading" className="text-[26px] font-black uppercase leading-none tracking-[-0.035em] sm:text-4xl">
              {isInsta ? "Instagram Channels" : "YouTube Channels"}
            </h1>
            <Sticker color="#FFE14D" rotate={-3} className="min-h-[48px] px-7 text-[11px] sm:text-xs">
              {platformChannels.length} Connected
            </Sticker>
          </div>
          <p className="mt-2.5 max-w-2xl text-sm font-medium text-ink/75 sm:text-base">
            {isInsta
              ? "Turn video reels into executable code skills. Open a creator, pick a video and grab every script, prompt and skill."
              : "Turn YouTube tutorial videos into executable code skills. Open a creator, pick a video and grab every resource in one place."}
          </p>

          {trimmed ? (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-black uppercase tracking-wide" aria-live="polite">
              <span className="brut-pill bg-lime">
                {filtered.length} {filtered.length === 1 ? "match" : "matches"} for “{query.trim()}”
              </span>
              <button type="button" onClick={() => updateQuery("")} className="brut-btn brut-btn-sm bg-paper px-3 py-1 text-[10px]">
                <X className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
                Clear search
              </button>
            </div>
          ) : null}

          {filtered.length > 0 ? (
            <div className="mt-7 grid grid-cols-1 gap-x-6 gap-y-8 md:grid-cols-2 lg:gap-x-8 lg:gap-y-9">
              {filtered.map((channel) => (
                <ChannelCard key={channel.id} channel={channel} />
              ))}
            </div>
          ) : (
            <div className="brut-card mt-7 flex flex-col items-center justify-center px-5 py-12 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl border-brut border-ink bg-coral shadow-brut">
                <SearchX className="h-8 w-8" strokeWidth={2.6} aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-2xl font-black uppercase tracking-tight">No matches found</h2>
              <p className="mt-2 max-w-md text-sm font-medium text-ink/70">
                Nothing on {isInsta ? "Instagram" : "YouTube"} matched “{query.trim()}”. Try a creator name, handle, video
                title or topic like “prompt”, “python” or “AI”.
              </p>
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button type="button" onClick={() => updateQuery("")} className="brut-btn bg-sun px-5 py-2.5">
                  Clear search
                </button>
                <button type="button" onClick={() => pickTab(isInsta ? "youtube" : "insta")} className="brut-btn bg-paper px-5 py-2.5">
                  Explore {isInsta ? "YouTube" : "Instagram"}
                </button>
              </div>
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
