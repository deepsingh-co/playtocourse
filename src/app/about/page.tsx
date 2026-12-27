import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, HeartHandshake, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { absoluteUrl, breadcrumbJsonLd, DEFAULT_OG_ALT, DEFAULT_SOCIAL_DESCRIPTION, organizationJsonLd, SITE_NAME } from "@/lib/seo";

const DESCRIPTION =
  "Why PlayToCourse exists: turning long, valuable YouTube videos into calm, structured courses people actually finish — without replacing the creators who made them.";

export const metadata: Metadata = {
  title: "About",
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    url: "/about",
    siteName: SITE_NAME,
    title: `About · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: DEFAULT_OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: `About · ${SITE_NAME}`,
    description: DEFAULT_SOCIAL_DESCRIPTION,
    images: ["/og.png"],
  },
};

export default function AboutPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: `About ${SITE_NAME}`,
            description: DESCRIPTION,
            url: absoluteUrl("/about"),
            mainEntity: organizationJsonLd(),
          },
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "About", path: "/about" },
          ]),
        ]}
      />
      <div className="page-container">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow justify-center">
            <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
            About PlayToCourse
          </p>
          <h1 className="mt-3 text-balance font-display text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[3.4rem]">
            The internet has enough videos.{" "}
            <span className="font-serif text-[1.08em] font-normal italic text-brand">It needs more follow-through.</span>
          </h1>
          <p className="mt-5 text-pretty text-[1.06rem] leading-relaxed text-ink-soft">
            PlayToCourse is a small, independent project with one stubborn goal: help people finish learning things
            they start. We take the brilliant teaching already on YouTube and wrap it in the structure a course
            deserves.
          </p>
        </div>

        <div className="mx-auto mt-14 grid max-w-4xl gap-5 md:grid-cols-3">
          {[
            {
              icon: BookOpen,
              title: "The problem: tabs, not learning",
              copy: "Most of us have a watch-later list full of great tutorials. A 12-hour video sits there because it is too long to start and too vague to schedule. So it stays unwatched — and we feel vaguely bad about it.",
            },
            {
              icon: Sparkles,
              title: "The idea: keep the teaching, add the course",
              copy: "A long video already has a teacher, examples and a narrative. What it lacks is chunking, recall, notes and a plan. PlayToCourse adds exactly those things — and leaves the teaching to the creator.",
            },
            {
              icon: HeartHandshake,
              title: "The promise: calm, honest tools",
              copy: "No dark patterns, no fake streaks, no invented testimonials, no fake urgency. When a course is in guide mode because AI authoring isn’t configured, we tell you. Honesty is part of the product.",
            },
          ].map((card) => (
            <article key={card.title} className="card p-6 shadow-soft">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime text-on-lime">
                <card.icon className="h-5 w-5" aria-hidden />
              </span>
              <h2 className="mt-4 font-display text-[1.2rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
                {card.title}
              </h2>
              <p className="mt-2.5 text-[0.92rem] leading-relaxed text-ink-soft">{card.copy}</p>
            </article>
          ))}
        </div>

        <section className="mx-auto mt-16 max-w-3xl">
          <div className="prose-page card p-7 md:p-10">
            <h2 className="!mt-0">How a video becomes a course</h2>
            <p>
              When you paste a public YouTube link, PlayToCourse reads the video’s public metadata, its transcript
              (when captions exist) and any chapter timestamps the creator wrote in the description. It then plans
              lessons at natural topic shifts and writes a short summary, key points, key terms and two quiz
              questions per lesson. Every quiz answer is tied to the moment in the video where it is explained.
            </p>
            <p>
              If the site operator has connected an AI provider, the model drafts those notes and questions from the
              transcript, and PlayToCourse validates every field and timestamp before saving. If no AI provider is
              configured, imports still work in <strong>guide mode</strong>: lessons follow the creator’s chapters or
              even time slices, with honest notes asking you to capture your own takeaways. Curated library courses
              are written by hand and always include full notes and quizzes.
            </p>

            <h2>What we will never do</h2>
            <ul>
              <li>Re-upload, re-host or replace the original video. Playback happens through YouTube’s privacy-enhanced embed.</li>
              <li>Sell your personal data, show ads, or use your private notes to train anything.</li>
              <li>Claim a creator endorses PlayToCourse. Courses credit and link back to the original channel.</li>
              <li>Invent testimonials or learner numbers. The stats on our home page come straight from the live library.</li>
            </ul>

            <h2>How it’s built</h2>
            <p>
              PlayToCourse is a modern web app built with Next.js and TypeScript, backed by a libSQL/Turso database.
              Passwords are hashed with bcrypt, sessions are opaque tokens stored hashed, every mutation is protected
              against CSRF, and rate limits are enforced server-side. Security isn’t a feature we bolted on at the
              end — it shaped how the app was put together.
            </p>
          </div>
        </section>

        <section id="contact" className="mx-auto mt-14 max-w-3xl scroll-mt-28">
          <div className="relative overflow-hidden rounded-[32px] bg-[#1b2a14] px-6 py-10 text-[#f3f5e7] md:px-10 md:py-12">
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#b8c85e]/20 blur-3xl" />
            <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
              <div className="max-w-lg">
                <p className="eyebrow text-[#b8c85e]">
                  <Mail className="h-3.5 w-3.5" aria-hidden />
                  Say hello
                </p>
                <h2 className="mt-3 font-display text-[1.8rem] font-semibold leading-tight tracking-[-0.025em] sm:text-[2.1rem]">
                  Found a bug? Know a video that deserves a course?
                </h2>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-[#f3f5e7]/72">
                  We read everything. Tell us what worked, what didn’t, and which tutorial you’ve been avoiding —
                  we might turn it into the next course in the library.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.92rem]">
                  <a href="mailto:hello@playtocourse.com" className="link-underline inline-flex items-center gap-1.5 font-semibold text-[#dde8b4]">
                    <Mail className="h-4 w-4" aria-hidden />
                    hello@playtocourse.com
                  </a>
                  <span className="inline-flex items-center gap-1.5 text-[#f3f5e7]/60">
                    <ShieldCheck className="h-4 w-4" aria-hidden />
                    We usually reply within a few days
                  </span>
                </div>
              </div>
              <Link href="/courses" className="btn btn-lime shrink-0">
                Explore the library
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </section>
      </div>
    </MarketingShell>
  );
}
