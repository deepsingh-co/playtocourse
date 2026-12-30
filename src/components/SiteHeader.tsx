import Link from "next/link";
import { Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PlatformIcon } from "@/components/PlatformBadges";
import { cn } from "@/lib/format";
import type { Platform } from "@/lib/types";

const tabBase =
  "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-transparent px-3 py-1.5 text-sm font-black leading-none tracking-tight transition-all duration-100 sm:flex-none sm:px-5";

export function TabLinks({ activeTab, instaCount = 4, youtubeCount = 4 }: { activeTab: Platform; instaCount?: number; youtubeCount?: number }) {
  return (
    <div className="flex w-full items-center gap-1 rounded-full border-brut border-ink bg-paper p-1 shadow-brut sm:w-auto">
      <Link
        href="/?tab=insta"
        aria-current={activeTab === "insta" ? "page" : undefined}
        className={cn(tabBase, activeTab === "insta" ? "border-ink bg-lime shadow-brut-sm" : "hover:bg-white")}
      >
        Insta ({instaCount})
      </Link>
      <Link
        href="/?tab=youtube"
        aria-current={activeTab === "youtube" ? "page" : undefined}
        className={cn(tabBase, activeTab === "youtube" ? "border-ink bg-coral shadow-brut-sm" : "hover:bg-white")}
      >
        YouTube ({youtubeCount})
      </Link>
    </div>
  );
}

export function SiteHeader({
  activeTab,
  instaCount = 4,
  youtubeCount = 4,
}: {
  activeTab: Platform;
  instaCount?: number;
  youtubeCount?: number;
}) {
  const placeholder = "Search creators or scripts...";
  return (
    <header className="sticky top-0 z-40 border-b-brut border-ink bg-paper/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:grid lg:grid-cols-[auto_1fr_auto] lg:items-center lg:gap-6">
        <Logo />
        <div className="flex justify-center">
          <TabLinks activeTab={activeTab} instaCount={instaCount} youtubeCount={youtubeCount} />
        </div>
        <form action="/" method="get" className="relative w-full lg:w-[320px]">
          <input type="hidden" name="tab" value={activeTab} />
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/55" strokeWidth={2.8} aria-hidden="true" />
          <input
            type="search"
            name="q"
            placeholder={placeholder}
            aria-label={placeholder}
            className="w-full rounded-xl border-brut border-ink bg-white py-2.5 pl-9 pr-9 text-sm font-semibold text-ink outline-none shadow-brut-sm placeholder:font-medium placeholder:text-ink/40 focus:shadow-brut"
          />
          <button
            type="submit"
            aria-label="Search"
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg border-2 border-ink bg-sun transition-transform hover:-translate-y-[calc(50%+1px)] active:translate-y-[-50%]"
          >
            <PlatformIcon platform={activeTab} className="hidden" />
            <span className="text-[10px] font-black" aria-hidden="true">→</span>
          </button>
        </form>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-14 border-t-brut border-ink bg-paper">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start gap-3 px-4 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2">
          <Logo compact />
        </div>
        <p className="text-xs font-bold uppercase tracking-wide text-ink/65 sm:text-right">
          Scripts, prompts &amp; skills from creators you follow · No login needed
        </p>
      </div>
    </footer>
  );
}
