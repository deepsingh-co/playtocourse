"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Menu, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/format";
import { SITE_BRAND_LINE } from "@/lib/config";

interface NavLink {
  href: string;
  label: string;
  isActive: (pathname: string) => boolean;
}

const NAV_LINKS: NavLink[] = [
  {
    href: "/",
    label: "Channels",
    isActive: (p) => p === "/" || p.startsWith("/channel/"),
  },
  {
    href: "/blog",
    label: "Blog",
    isActive: (p) => p === "/blog" || p.startsWith("/blog/"),
  },
  {
    href: "/contact",
    label: "Contact",
    isActive: (p) => p === "/contact",
  },
];

const DOWNLOADER_HREF = "/tools/video-downloader";

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const downloaderActive = pathname === DOWNLOADER_HREF || pathname.startsWith(`${DOWNLOADER_HREF}/`);

  return (
    <header className="sticky top-0 z-40 border-b-brut border-ink bg-paper/95 backdrop-blur">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:border-brut focus:border-ink focus:bg-sun focus:px-4 focus:py-2 focus:text-sm focus:font-black"
      >
        Skip to content
      </a>
      <div className="relative mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => {
            const active = link.isActive(pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-xl border-2 px-3.5 py-2 text-[13px] font-black uppercase leading-none tracking-wide transition-all duration-100",
                  active
                    ? "border-ink bg-sun shadow-brut-sm"
                    : "border-transparent text-ink/80 hover:border-ink hover:bg-white hover:text-ink",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={DOWNLOADER_HREF}
            aria-current={downloaderActive ? "page" : undefined}
            className={cn(
              "brut-btn brut-btn-sm hidden px-3.5 py-2 text-[12px] lg:inline-flex",
              downloaderActive ? "bg-sky" : "bg-lime",
            )}
          >
            <Download className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
            Video Downloader
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-10 w-10 items-center justify-center rounded-xl border-brut border-ink bg-paper shadow-brut-sm transition-transform active:translate-x-0.5 active:translate-y-0.5 lg:hidden"
          >
            {open ? <X className="h-5 w-5" strokeWidth={3} aria-hidden="true" /> : <Menu className="h-5 w-5" strokeWidth={3} aria-hidden="true" />}
          </button>
        </div>

        {open ? (
          <div
            id="mobile-nav"
            className="absolute left-0 right-0 top-full z-50 border-b-brut border-ink bg-paper px-4 pb-5 pt-3 shadow-brut-lg lg:hidden"
          >
            <nav className="flex flex-col gap-2" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => {
                const active = link.isActive(pathname);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between rounded-xl border-brut border-ink px-4 py-3 text-sm font-black uppercase tracking-tight shadow-brut-sm",
                      active ? "bg-sun" : "bg-white",
                    )}
                  >
                    {link.label}
                    <span aria-hidden="true" className="font-mono-code text-xs opacity-60">
                      →
                    </span>
                  </Link>
                );
              })}
              <Link
                href={DOWNLOADER_HREF}
                aria-current={downloaderActive ? "page" : undefined}
                className={cn(
                  "brut-btn mt-1 w-full py-3 text-sm",
                  downloaderActive ? "bg-sky" : "bg-lime",
                )}
              >
                <Download className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                Video Downloader
              </Link>
            </nav>
          </div>
        ) : null}
      </div>
    </header>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-16 border-t-brut border-ink bg-paper">
      <div className="mx-auto w-full max-w-7xl px-4 py-9 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.1fr]">
          <div>
            <Logo compact />
            <p className="mt-3 max-w-xs text-sm font-medium leading-snug text-ink/70">
              {SITE_BRAND_LINE}. Real creator videos turned into readable guides with prompts, PDFs, links, images and
              downloadable skills attached.
            </p>
            <p className="mt-3 inline-flex rounded-lg border-2 border-ink bg-lime px-2.5 py-1 text-[10px] font-black uppercase tracking-wide">
              Free · No login needed
            </p>
          </div>

          <div>
            <p className="font-mono-code text-[10px] font-black uppercase tracking-[0.16em] text-ink/50">Explore</p>
            <ul className="mt-3 space-y-2 text-sm font-extrabold">
              <li>
                <Link href="/?tab=insta" className="hover:underline hover:decoration-2 hover:underline-offset-2">
                  Instagram creators
                </Link>
              </li>
              <li>
                <Link href="/?tab=youtube" className="hover:underline hover:decoration-2 hover:underline-offset-2">
                  YouTube creators
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:underline hover:decoration-2 hover:underline-offset-2">
                  All blog guides
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-mono-code text-[10px] font-black uppercase tracking-[0.16em] text-ink/50">Tools</p>
            <ul className="mt-3 space-y-2 text-sm font-extrabold">
              <li>
                <Link href={DOWNLOADER_HREF} className="hover:underline hover:decoration-2 hover:underline-offset-2">
                  Video Downloader
                </Link>
              </li>
              <li>
                <Link href={`${DOWNLOADER_HREF}#thumbnail`} className="hover:underline hover:decoration-2 hover:underline-offset-2">
                  Thumbnail Downloader
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:underline hover:decoration-2 hover:underline-offset-2">
                  Contact us
                </Link>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border-brut border-ink bg-sun p-4 shadow-brut-sm">
            <p className="text-sm font-black uppercase leading-tight tracking-tight">Are you a creator?</p>
            <p className="mt-1.5 text-xs font-semibold leading-snug text-ink/75">
              Suggest your channel or a video and we will turn it into a guide with your resources.
            </p>
            <Link href="/contact" className="brut-btn brut-btn-sm mt-3 w-full bg-paper px-3 py-2 text-[11px]">
              Suggest a creator →
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t-2 border-dashed border-ink/20 pt-5 text-[11px] font-semibold text-ink/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} Play To Course. All videos, names and trademarks belong to their respective owners.</p>
          <p className="font-mono-code uppercase tracking-wide">Not affiliated with Instagram or YouTube.</p>
        </div>
      </div>
    </footer>
  );
}
