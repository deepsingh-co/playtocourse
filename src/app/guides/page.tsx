import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Clock, GraduationCap, Sparkles } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { JsonLd } from "@/components/json-ld";
import { GUIDES } from "@/content/guides";
import { breadcrumbJsonLd, collectionPageJsonLd, DEFAULT_OG_ALT, DEFAULT_SOCIAL_DESCRIPTION, SITE_NAME } from "@/lib/seo";

const TITLE = "Study guides for learning from YouTube";
const DESCRIPTION =
  "Practical guides on turning YouTube videos into finishable courses, using active recall and quizzes, and building a self-paced learning plan that survives a busy week.";

export const metadata: Metadata = {
  title: "Study guides",
  description: DESCRIPTION,
  keywords: ["how to learn from YouTube", "active recall", "self-paced learning plan", "online study guide"],
  alternates: { canonical: "/guides" },
  openGraph: {
    type: "website",
    url: "/guides",
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: DEFAULT_OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} · ${SITE_NAME}`,
    description: DEFAULT_SOCIAL_DESCRIPTION,
    images: ["/og.png"],
  },
};

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function GuidesPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Study guides", path: "/guides" },
          ]),
          collectionPageJsonLd({
            name: TITLE,
            description: DESCRIPTION,
            path: "/guides",
            items: GUIDES.map((guide) => ({ name: guide.title, path: `/guides/${guide.slug}` })),
          }),
        ]}
      />

      <div className="page-container">
        <div className="mx-auto max-w-3xl text-center">
          <p className="eyebrow justify-center">
            <GraduationCap className="h-3.5 w-3.5 text-brand" aria-hidden />
            Study guides
          </p>
          <h1 className="mt-3 text-balance font-display text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[3.3rem]">
            Learn how to learn from{" "}
            <span className="font-serif text-[1.08em] font-normal italic text-brand">YouTube.</span>
          </h1>
          <p className="mt-5 text-pretty text-[1.04rem] leading-relaxed text-ink-soft">
            No hacks, no shortcuts and no fake study stats. Just practical, friendly guides to turning long videos
            into courses you finish — and making sure the ideas stay with you afterwards.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-5xl gap-6 md:mt-16">
          {GUIDES.map((guide, index) => (
            <article
              key={guide.slug}
              className="card group relative overflow-hidden p-6 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift md:p-8"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute -right-16 -top-20 h-52 w-52 rounded-full bg-lime/60 blur-2xl transition-opacity group-hover:opacity-100 md:opacity-70"
              />
              <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-[0.76rem] font-semibold text-ink-mute">
                    <span className="chip border-transparent bg-lime text-on-lime">{guide.category}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" aria-hidden />
                      {guide.readingMinutes} min read
                    </span>
                    <span aria-hidden>·</span>
                    <time dateTime={guide.publishedAt}>{formatDate(guide.publishedAt)}</time>
                    {index === 0 && <span className="chip bg-peach text-on-peach">Start here</span>}
                  </div>
                  <h2 className="mt-4 text-balance font-display text-[1.55rem] font-semibold leading-[1.1] tracking-[-0.025em] text-ink md:text-[1.85rem]">
                    <Link href={`/guides/${guide.slug}`} className="outline-none after:absolute after:inset-0 hover:text-brand">
                      {guide.title}
                    </Link>
                  </h2>
                  <p className="mt-3 text-[0.96rem] leading-relaxed text-ink-soft">{guide.dek}</p>
                </div>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand text-on-brand transition-transform duration-300 group-hover:translate-x-1">
                  <ArrowRight className="h-5 w-5" aria-hidden />
                </span>
              </div>
            </article>
          ))}
        </div>

        <aside className="mx-auto mt-14 max-w-5xl overflow-hidden rounded-[32px] bg-[#1b2a14] px-6 py-10 text-[#f3f5e7] md:px-10 md:py-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow text-[#b8c85e]">
                <BookOpen className="h-3.5 w-3.5" aria-hidden />
                Put the advice to work
              </p>
              <h2 className="mt-3 font-display text-[1.8rem] font-semibold leading-[1.08] tracking-[-0.025em] sm:text-[2.15rem]">
                Reading about studying is easy. Finishing a course feels{" "}
                <span className="font-serif text-[1.07em] font-normal italic text-[#dde8b4]">even better.</span>
              </h2>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-[#f3f5e7]/70">
                Pick a short curated course or paste a YouTube link. PlayToCourse adds lessons, notes, quizzes and a
                daily plan — and a trophy when you reach the end.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row md:flex-col">
              <Link href="/courses" className="btn btn-lime">
                Browse the course library
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/new"
                className="btn border-white/20 bg-white/5 text-[#f3f5e7] hover:bg-white/10"
              >
                <Sparkles className="h-4 w-4" aria-hidden />
                Build a course from a link
              </Link>
            </div>
          </div>
        </aside>

        <p className="mx-auto mt-8 max-w-2xl text-center text-[0.82rem] text-ink-mute">
          New guides are added as PlayToCourse grows. Have a study question you want answered?{" "}
          <a href="mailto:hello@playtocourse.com" className="font-semibold text-brand link-underline">
            Tell us
          </a>
          .
        </p>
      </div>
    </MarketingShell>
  );
}
