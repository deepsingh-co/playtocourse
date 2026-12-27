import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, HelpCircle, Sparkles } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbJsonLd, DEFAULT_OG_ALT, faqJsonLd, SITE_NAME } from "@/lib/seo";

const DESCRIPTION =
  "PlayToCourse is free during beta. Unlimited curated courses, placement tests, study notes, quizzes, trophies and a daily plan — no credit card required.";

export const metadata: Metadata = {
  title: "Pricing",
  description: DESCRIPTION,
  keywords: ["free online courses", "PlayToCourse pricing", "free learning beta", "no credit card courses"],
  alternates: { canonical: "/pricing" },
  openGraph: {
    type: "website",
    url: "/pricing",
    siteName: SITE_NAME,
    title: `Pricing · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: DEFAULT_OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: `Pricing · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: ["/og.png"],
  },
};

const INCLUDED = [
  "Every curated course in the library",
  "Import public YouTube videos into your own private courses",
  "Placement tests that skip lessons you already know",
  "Study notes, key terms and timestamps for every lesson",
  "Two server-graded quiz questions per lesson, with replay links",
  "Timestamped personal notes collected in one place",
  "A daily plan that adapts to 30, 60, 90 or 120 minutes a day",
  "Progress, quiz accuracy and weekly activity on Today",
  "A trophy, stars and a completion note for every course you finish",
];

const FAQ = [
  {
    q: "Is PlayToCourse really free?",
    a: "Yes. PlayToCourse is free while it is in beta. Every feature on this page is available without a credit card, and you will never be surprised by a paywall on a lesson you already started.",
  },
  {
    q: "What happens after beta?",
    a: "If we introduce a paid tier later, it will be for heavy custom-import usage and clearly announced in advance. We will never remove access to notes you have already written or quietly charge a card we never asked for.",
  },
  {
    q: "Why do some imported courses say “Guide mode”?",
    a: "Building AI-written notes and quizzes requires the site operator to connect an AI provider. When that is not configured, imports still work: PlayToCourse splits the video at the creator’s own chapters (or sensible time slices) and labels the course honestly as a guide so you can take your own notes as you watch. Curated library courses always include full notes and quizzes.",
  },
  {
    q: "Are there limits on importing videos?",
    a: "Only fair-use limits that keep the service healthy for everyone — currently 15 imports per hour per network and 25 per day per account. Importing a video that already exists in the library reuses it instantly and doesn’t count against you.",
  },
  {
    q: "Do I need to install anything?",
    a: "No. PlayToCourse runs in your browser. The videos play from YouTube, so you can watch lessons on any device where YouTube works.",
  },
];

export default function PricingPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={[
          faqJsonLd(FAQ),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Pricing", path: "/pricing" },
          ]),
        ]}
      />
      <div className="page-container">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow justify-center">
            <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
            Pricing
          </p>
          <h1 className="mt-3 text-balance font-display text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[3.4rem]">
            Free while it’s in{" "}
            <span className="font-serif text-[1.08em] font-normal italic text-brand">beta.</span>
          </h1>
          <p className="mt-5 text-pretty text-[1.05rem] leading-relaxed text-ink-soft">
            One simple plan: everything PlayToCourse offers, free, with no credit card and no trial countdown. We’d
            rather earn your trust by helping you finish a course first.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
          <div className="card relative overflow-hidden p-7 shadow-lift md:p-9">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-lime/70 blur-2xl"
            />
            <div className="relative">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-[1.4rem] font-semibold tracking-[-0.02em] text-ink">Beta learner</h2>
                <span className="chip border-transparent bg-lime text-on-lime">Everything included</span>
              </div>

              <div className="mt-5 flex items-end gap-2">
                <span className="font-display text-[3.6rem] font-semibold leading-none tracking-[-0.04em] text-ink">$0</span>
                <span className="pb-1.5 text-[0.95rem] font-medium text-ink-mute">/ month, for now</span>
              </div>
              <p className="mt-2 text-[0.9rem] text-ink-soft">
                No card required. No auto-billing. Cancel nothing, because there is nothing to cancel.
              </p>

              <ul className="mt-6 grid gap-3">
                {INCLUDED.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[0.93rem] leading-snug text-ink-soft">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success-bg text-success">
                      <Check className="h-3 w-3" aria-hidden />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>

              <Link href="/signup" className="btn btn-primary btn-lg btn-block mt-8">
                Start learning free
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <p className="mt-3 text-center text-[0.78rem] text-ink-mute">
                Already have an account?{" "}
                <Link href="/login" className="link-underline font-medium text-ink">
                  Sign in
                </Link>
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-5">
            <div className="card bg-paper-2 p-6 md:p-7">
              <h2 className="font-display text-[1.2rem] font-semibold tracking-[-0.015em] text-ink">
                Why give it away?
              </h2>
              <p className="mt-2.5 text-[0.92rem] leading-relaxed text-ink-soft">
                PlayToCourse is new. Every course you import, every quiz you take and every note you write helps us
                learn what makes a long video actually finishable. Being free during beta is our way of saying
                thanks for helping us build it.
              </p>
            </div>

            <div className="card flex flex-1 flex-col justify-between gap-6 bg-[#1b2a14] p-6 text-[#f3f5e7] md:p-7">
              <div>
                <p className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-[#b8c85e]">What stays true</p>
                <ul className="mt-4 space-y-3 text-[0.92rem] leading-snug text-[#f3f5e7]/85">
                  <li>No countdown timers or fake scarcity.</li>
                  <li>No locked lessons halfway through a course.</li>
                  <li>Any future price will be announced before it applies to you.</li>
                </ul>
              </div>
              <Link
                href="/about"
                className="inline-flex w-fit items-center gap-1.5 text-[0.9rem] font-semibold text-[#dde8b4] hover:text-white"
              >
                Read why we built PlayToCourse
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>

        <section className="mx-auto mt-20 max-w-3xl">
          <div className="text-center">
            <p className="eyebrow justify-center">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden />
              Questions
            </p>
            <h2 className="mt-3 font-display text-[1.9rem] font-semibold tracking-[-0.03em] text-ink sm:text-[2.3rem]">
              Good to know before you start.
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="group card px-5 py-4 open:shadow-soft md:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[0.98rem] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-paper-2 text-ink-mute transition-transform duration-200 group-open:rotate-45">
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                      <path d="M8 3v10M3 8h10" />
                    </svg>
                  </span>
                </summary>
                <p className="mt-3 text-[0.93rem] leading-relaxed text-ink-soft">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </MarketingShell>
  );
}
