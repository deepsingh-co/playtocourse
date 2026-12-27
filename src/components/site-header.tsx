"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LayoutDashboard, Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/courses", label: "Courses" },
  { href: "/guides", label: "Guides" },
  { href: "/pricing", label: "Pricing" },
];

export function SiteHeader({ signedIn = false }: { signedIn?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const [lastPathname, setLastPathname] = useState(pathname);

  // Close the mobile menu whenever navigation lands on a new route.
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 md:top-4">
      <div
        className={cn(
          "mx-auto flex h-[58px] max-w-[980px] items-center justify-between gap-2 rounded-full border border-line/80 bg-card/80 pl-4 pr-2.5 backdrop-blur-xl transition-shadow duration-300",
          scrolled || open ? "shadow-lift" : "shadow-soft",
        )}
      >
        <Logo />

        <nav aria-label="Primary" className="hidden items-center gap-0.5 text-[0.9rem] font-medium text-ink-soft lg:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap rounded-full px-3.5 py-2 transition-colors hover:bg-paper-2 hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {signedIn ? (
            <Link href="/dashboard" className="btn btn-primary btn-sm hidden sm:inline-flex">
              <LayoutDashboard className="h-4 w-4" aria-hidden />
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                Sign in
              </Link>
              <Link href="/signup" className="btn btn-primary btn-sm hidden sm:inline-flex">
                Start learning
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-card/70 text-ink transition-colors hover:bg-paper-2 lg:hidden"
          >
            {open ? <X className="h-[18px] w-[18px]" aria-hidden /> : <Menu className="h-[18px] w-[18px]" aria-hidden />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="mobile-nav"
          className="mx-auto mt-2 max-h-[calc(100dvh-5.5rem)] max-w-[980px] animate-slide-up overflow-y-auto overscroll-contain rounded-3xl border border-line bg-card/95 p-3 shadow-lift backdrop-blur-xl lg:hidden"
        >
          <nav aria-label="Mobile" className="grid grid-cols-1 gap-0.5">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-2xl px-4 py-3 text-[0.95rem] font-medium text-ink-soft transition-colors hover:bg-paper-2 hover:text-ink"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-2 grid grid-cols-1 gap-2 border-t border-line pt-3">
            {signedIn ? (
              <Link href="/dashboard" onClick={() => setOpen(false)} className="btn btn-primary btn-block">
                <LayoutDashboard className="h-4 w-4" aria-hidden />
                Open dashboard
              </Link>
            ) : (
              <>
                <Link href="/signup" onClick={() => setOpen(false)} className="btn btn-primary btn-block">
                  Start learning — it&apos;s free
                </Link>
                <Link href="/login" onClick={() => setOpen(false)} className="btn btn-secondary btn-block">
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
