"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Search, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/format";
import type { Platform } from "@/lib/types";

export type NavSection = Platform | "insta-downloader" | "youtube-downloader";

const desktopPillBase =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1.5 text-xs font-black leading-none tracking-tight transition-all duration-100 xl:px-3.5 xl:text-[13px]";

const mobilePillBase =
  "inline-flex w-full items-center justify-center gap-1 whitespace-nowrap rounded-xl border-brut border-ink px-2 py-2.5 text-[11px] font-black leading-none tracking-tight transition-all duration-100 sm:text-xs";

export function SiteHeader({
  activeTab,
  instaCount = 4,
  youtubeCount = 4,
  query,
  onQueryChange,
  onTabChange,
}: {
  activeTab: NavSection;
  instaCount?: number;
  youtubeCount?: number;
  query?: string;
  onQueryChange?: (next: string) => void;
  onTabChange?: (next: Platform) => void;
}) {
  const [mobileSearchOpen, setMobileSearchOpen] = useState(Boolean(query));
  const isControlledSearch = typeof onQueryChange === "function";
  const searchValue = query ?? "";
  const searchActionTab: Platform = activeTab === "youtube" || activeTab === "youtube-downloader" ? "youtube" : "insta";
  const placeholder = "Search creators or scripts...";

  const isInsta = activeTab === "insta";
  const isYouTube = activeTab === "youtube";
  const isInstaDl = activeTab === "insta-downloader";
  const isYtDl = activeTab === "youtube-downloader";

  const renderInstaNav = (mobile: boolean) => {
    const className = mobile
      ? cn(mobilePillBase, isInsta ? "bg-lime shadow-brut-sm" : "bg-paper hover:bg-white")
      : cn(desktopPillBase, isInsta ? "border-ink bg-lime shadow-brut-sm" : "border-transparent hover:bg-white");
    const label = mobile ? `Insta (${instaCount})` : `Insta (${instaCount})`;
    if (onTabChange) {
      return (
        <button
          type="button"
          role="tab"
          aria-selected={isInsta}
          onClick={() => onTabChange("insta")}
          className={className}
        >
          {label}
        </button>
      );
    }
    return (
      <Link href="/?tab=insta" aria-current={isInsta ? "page" : undefined} className={className}>
        {label}
      </Link>
    );
  };

  const renderYouTubeNav = (mobile: boolean) => {
    const className = mobile
      ? cn(mobilePillBase, isYouTube ? "bg-coral shadow-brut-sm" : "bg-paper hover:bg-white")
      : cn(desktopPillBase, isYouTube ? "border-ink bg-coral shadow-brut-sm" : "border-transparent hover:bg-white");
    const label = `YouTube (${youtubeCount})`;
    if (onTabChange) {
      return (
        <button
          type="button"
          role="tab"
          aria-selected={isYouTube}
          onClick={() => onTabChange("youtube")}
          className={className}
        >
          {label}
        </button>
      );
    }
    return (
      <Link href="/?tab=youtube" aria-current={isYouTube ? "page" : undefined} className={className}>
        {label}
      </Link>
    );
  };

  const renderSearchBox = (compact: boolean) => {
    if (isControlledSearch) {
      return (
        <div className={cn("relative w-full", !compact && "lg:w-[220px] xl:w-[250px]")}>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/55"
            strokeWidth={2.8}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchValue}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="w-full rounded-xl border-brut border-ink bg-white py-2 pl-9 pr-9 text-sm font-semibold text-ink outline-none shadow-brut-sm placeholder:font-medium placeholder:text-ink/40 focus:shadow-brut [&::-webkit-search-cancel-button]:hidden"
          />
          {searchValue ? (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-ink bg-sun transition-transform hover:-translate-y-[calc(50%+1px)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      );
    }

    return (
      <form action="/" method="get" className={cn("relative w-full", !compact && "lg:w-[220px] xl:w-[250px]")}>
        <input type="hidden" name="tab" value={searchActionTab} />
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/55"
          strokeWidth={2.8}
          aria-hidden="true"
        />
        <input
          type="search"
          name="q"
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full rounded-xl border-brut border-ink bg-white py-2 pl-9 pr-9 text-sm font-semibold text-ink outline-none shadow-brut-sm placeholder:font-medium placeholder:text-ink/40 focus:shadow-brut [&::-webkit-search-cancel-button]:hidden"
        />
        <button
          type="submit"
          aria-label="Search"
          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-ink bg-sun text-[10px] font-black transition-transform hover:-translate-y-[calc(50%+1px)]"
        >
          →
        </button>
      </form>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b-brut border-ink bg-paper/95 backdrop-blur">
      {/* Desktop balanced full-width 3-zone navbar */}
      <div className="mx-auto hidden w-full max-w-[1440px] items-center gap-6 px-6 py-3 lg:grid lg:grid-cols-[auto_1fr_auto] lg:px-8">
        <Logo compact />

        <nav
          aria-label="Primary navigation"
          className="flex justify-center"
        >
          <div
            className="inline-flex items-center gap-1 rounded-full border-brut border-ink bg-paper p-1 shadow-brut"
            role={onTabChange ? "tablist" : undefined}
          >
            {renderInstaNav(false)}
            {renderYouTubeNav(false)}
            <Link
              href="/insta-downloader"
              aria-current={isInstaDl ? "page" : undefined}
              className={cn(
                desktopPillBase,
                isInstaDl
                  ? "border-ink bg-sky shadow-brut-sm"
                  : "border-transparent bg-sky/35 hover:border-ink/40 hover:bg-sky/70",
              )}
            >
              <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />
              Insta Downloader
            </Link>
            <Link
              href="/youtube-downloader"
              aria-current={isYtDl ? "page" : undefined}
              className={cn(
                desktopPillBase,
                isYtDl
                  ? "border-ink bg-sun shadow-brut-sm"
                  : "border-transparent bg-sun/45 hover:border-ink/40 hover:bg-sun/80",
              )}
            >
              <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />
              YT Downloader
            </Link>
          </div>
        </nav>

        <div className="flex justify-end">{renderSearchBox(false)}</div>
      </div>

      {/* Mobile full-width balanced 2-row header */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2.5 px-4 py-3 sm:px-6 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <Logo compact />
          <button
            type="button"
            onClick={() => setMobileSearchOpen((open) => !open)}
            aria-expanded={mobileSearchOpen}
            aria-label={mobileSearchOpen ? "Close search" : "Open search"}
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-brut border-ink shadow-brut-sm transition-transform active:translate-x-[1px] active:translate-y-[1px]",
              mobileSearchOpen ? "bg-sun" : "bg-white",
            )}
          >
            {mobileSearchOpen ? (
              <X className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            )}
          </button>
        </div>

        {mobileSearchOpen ? <div className="w-full">{renderSearchBox(true)}</div> : null}

        <nav
          aria-label="Primary navigation"
          className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {renderInstaNav(true)}
          {renderYouTubeNav(true)}
          <Link
            href="/insta-downloader"
            aria-current={isInstaDl ? "page" : undefined}
            className={cn(
              mobilePillBase,
              isInstaDl ? "bg-sky shadow-brut-sm" : "bg-sky/45 hover:bg-sky",
            )}
          >
            <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />
            Insta DL
          </Link>
          <Link
            href="/youtube-downloader"
            aria-current={isYtDl ? "page" : undefined}
            className={cn(
              mobilePillBase,
              isYtDl ? "bg-sun shadow-brut-sm" : "bg-sun/55 hover:bg-sun",
            )}
          >
            <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={3} aria-hidden="true" />
            YT DL
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-14 border-t-brut border-ink bg-paper">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-4 px-4 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex flex-col gap-1.5">
          <Logo compact />
          <p className="text-xs font-bold uppercase tracking-wide text-ink/60">
            Scripts, prompts, skills &amp; free creator tools · No login needed
          </p>
        </div>
        <nav aria-label="Footer tools" className="flex flex-wrap items-center gap-2">
          <Link href="/?tab=insta" className="brut-pill bg-lime/65 hover:bg-lime">
            Instagram
          </Link>
          <Link href="/?tab=youtube" className="brut-pill bg-coral/65 hover:bg-coral">
            YouTube
          </Link>
          <Link href="/insta-downloader" className="brut-pill bg-sky/75 hover:bg-sky">
            Insta Downloader
          </Link>
          <Link href="/youtube-downloader" className="brut-pill bg-sun/85 hover:bg-sun">
            YT Downloader
          </Link>
        </nav>
      </div>
    </footer>
  );
}
