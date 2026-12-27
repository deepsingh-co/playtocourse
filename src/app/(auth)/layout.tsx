import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { HeroIllustration } from "@/components/landing/hero-illustration";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]">
      <div className="flex min-w-0 flex-col px-4 py-5 sm:px-5 sm:py-6 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-2">
          <Logo className="[&>span]:text-[1rem] sm:[&>span]:text-[1.16rem]" />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Link href="/" className="btn btn-ghost btn-sm !px-2.5 sm:!px-4">
              Back home
            </Link>
          </div>
        </div>

        <main id="main" className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[430px]">{children}</div>
        </main>

        <p className="text-center text-[0.78rem] leading-relaxed text-ink-mute">
          By continuing you agree to our{" "}
          <Link href="/terms" className="link-underline hover:text-ink">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="link-underline hover:text-ink">
            Privacy Policy
          </Link>
          .
        </p>
      </div>

      <aside className="relative m-3 hidden overflow-hidden rounded-[32px] bg-[#1b2a14] p-10 text-[#f3f5e7] lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-[#b8c85e]/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-[#c4b8d4]/15 blur-3xl"
        />

        <div className="relative">
          <p className="eyebrow text-[#b8c85e]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            A calmer way to learn online
          </p>
          <blockquote className="mt-6 max-w-md font-display text-[2.3rem] font-semibold leading-[1.06] tracking-[-0.03em]">
            “The best course is the one you{" "}
            <span className="font-serif text-[1.08em] font-normal italic text-[#dde8b4]">actually finish.</span>”
          </blockquote>
          <ul className="mt-8 space-y-3.5">
            {[
              "Long videos split into lessons that fit your day",
              "Study notes and quizzes pinned to the exact moment",
              "A placement check that skips what you already know",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-[0.95rem] leading-snug text-[#f3f5e7]/82">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#dde8b4] text-[#1b240c]">
                  <Check className="h-3 w-3" aria-hidden />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-10">
          <div className="overflow-hidden rounded-[26px] border border-white/15 shadow-2xl">
            <div className="aspect-[16/8.6]">
              <HeroIllustration />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3 text-[0.82rem]">
            <span className="font-semibold text-[#f3f5e7]">Free during beta</span>
            <span className="text-[#f3f5e7]/60">No credit card · No locked lessons</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
