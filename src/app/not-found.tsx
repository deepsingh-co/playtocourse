import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Compass, Home } from "lucide-react";
import { Logo } from "@/components/logo";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div id="top" className="flex min-h-dvh flex-col bg-paper">
      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Logo href="/" />
        <nav aria-label="Helpful links" className="flex items-center gap-1.5 text-[0.88rem] font-semibold">
          <Link
            href="/courses"
            className="rounded-full px-3.5 py-2 text-ink-soft transition-colors hover:bg-paper-2 hover:text-ink"
          >
            Courses
          </Link>
          <Link href="/login" className="btn btn-primary btn-sm">
            Sign in
          </Link>
        </nav>
      </header>

      <main id="main" className="relative flex flex-1 items-center overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-lime/70 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-20 bottom-0 h-72 w-72 rounded-full bg-peach/80 blur-3xl"
        />

        <div className="page-container relative grid w-full grid-cols-1 items-center gap-10 py-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:py-20">
          <div className="animate-fade-up">
            <p className="eyebrow">Error 404 · Wrong turn</p>
            <p className="mt-4 font-serif text-[5.5rem] italic leading-none text-brand sm:text-[7rem]">404</p>
            <h1 className="mt-3 text-balance font-display text-[2.1rem] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[2.8rem]">
              This page isn’t{" "}
              <span className="font-serif text-[1.07em] font-normal italic text-brand">on the lesson plan.</span>
            </h1>
            <p className="mt-4 max-w-lg text-pretty text-[1rem] leading-relaxed text-ink-soft">
              The link may be old, mistyped, or the page may have moved. The good news: there are plenty of real
              courses waiting for you in the library.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/" className="btn btn-primary btn-lg">
                <Home className="h-4 w-4" aria-hidden />
                Back to home
              </Link>
              <Link href="/courses" className="btn btn-secondary btn-lg">
                <Compass className="h-4 w-4 text-brand" aria-hidden />
                Browse the course library
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md animate-fade-up [animation-delay:120ms]">
            <div className="card overflow-hidden shadow-lift">
              <div className="flex items-center gap-2 border-b border-line bg-paper-2 px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-[#e7a59a]" aria-hidden />
                <span className="h-2.5 w-2.5 rounded-full bg-[#ecd08c]" aria-hidden />
                <span className="h-2.5 w-2.5 rounded-full bg-[#a9c98a]" aria-hidden />
                <span className="ml-2 flex-1 truncate rounded-full bg-card px-3 py-1 font-mono text-[0.72rem] text-ink-mute">
                  playtocourse.com/this-page-does-not-exist
                </span>
              </div>
              <div className="space-y-3 p-5">
                {[
                  { label: "Today’s plan", state: "Waiting for you", active: true },
                  { label: "Study notes", state: "Every lesson", active: false },
                  { label: "Recall quizzes", state: "Checked for you", active: false },
                  { label: "Placement check", state: "Skip what you know", active: false },
                ].map((row, index) => (
                  <div
                    key={row.label}
                    className={`flex items-center gap-3 rounded-2xl border px-3.5 py-3 ${
                      row.active ? "border-brand/30 bg-lime/70" : "border-line bg-paper"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[0.72rem] font-bold ${
                        row.active ? "bg-brand text-on-brand" : "bg-paper-2 text-ink-mute"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.88rem] font-semibold text-ink">{row.label}</p>
                      <p className="text-[0.76rem] text-ink-mute">{row.state}</p>
                    </div>
                    {row.active && <ArrowRight className="h-4 w-4 shrink-0 text-brand" aria-hidden />}
                  </div>
                ))}
              </div>
            </div>
            <div className="absolute -bottom-4 -right-3 rounded-full bg-ink px-4 py-2 text-[0.78rem] font-semibold text-paper shadow-lift sm:-right-5">
              This one isn’t on the syllabus
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
