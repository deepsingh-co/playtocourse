import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  GraduationCap,
  Link2,
  Sparkles,
  Target,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { JsonLd } from "@/components/json-ld";
import { GUIDES } from "@/content/guides";
import {
  DEFAULT_OG_ALT,
  DEFAULT_SOCIAL_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  softwareApplicationJsonLd,
} from "@/lib/seo";
import { CourseCard } from "@/components/course-card";
import { HeroScene } from "@/components/landing/hero-scene";
import { getAuthUser } from "@/lib/auth/session";
import { getFeaturedCourses, getLibraryStats } from "@/lib/queries/courses";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    locale: "en_US",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: DEFAULT_SOCIAL_DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: DEFAULT_OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: DEFAULT_SOCIAL_DESCRIPTION,
    images: [{ url: "/og.png", alt: DEFAULT_OG_ALT }],
  },
};

const STEPS = [
  {
    n: "01",
    title: "Paste a YouTube link",
    copy: "Copy the link to any public YouTube video — a 20-minute talk or a 16-hour lecture. Nothing is re-uploaded; the video stays on YouTube with its creator.",
    icon: Link2,
  },
  {
    n: "02",
    title: "Get a structured course",
    copy: "PlayToCourse reads the transcript and chapters, then shapes it into focused lessons with study notes, quizzes and a daily plan.",
    icon: Sparkles,
  },
  {
    n: "03",
    title: "Learn a little every day",
    copy: "Open Today’s plan, watch one lesson, test yourself and jot a note. Finish the course and earn a trophy for your shelf.",
    icon: Target,
  },
];

export default async function LandingPage() {
  const [user, stats, courses] = await Promise.all([
    getAuthUser(),
    getLibraryStats(),
    getFeaturedCourses(3),
  ]);

  const primaryHref = user ? "/dashboard" : "/signup";
  const primaryLabel = user ? "Continue learning" : "Start learning — it’s free";

  return (
    <div id="top" className="relative overflow-x-clip">
      <JsonLd data={softwareApplicationJsonLd()} />
      <SiteHeader signedIn={Boolean(user)} />

      <main id="main">
        {/* ───────────── Hero ───────────── */}
        <section className="relative lg:flex lg:min-h-[min(100svh,940px)] lg:items-center lg:pb-2 lg:pt-20">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[min(680px,92svh)] bg-[radial-gradient(60%_62%_at_32%_12%,color-mix(in_srgb,var(--lime)_48%,transparent),transparent_72%)] lg:bg-[radial-gradient(46%_58%_at_22%_28%,color-mix(in_srgb,var(--lime)_52%,transparent),transparent_74%)]"
          />
          <div className="page-container w-full">
            <div className="grid grid-cols-1 items-center gap-7 pb-8 pt-28 sm:gap-9 sm:pt-32 md:pb-10 lg:grid-cols-[minmax(0,1.06fr)_minmax(0,0.94fr)] lg:gap-4 lg:pb-0 lg:pt-0 xl:gap-8">
              <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:max-w-none lg:text-left">
                <h1 className="animate-fade-up text-balance font-display text-[clamp(2.05rem,10.2vw,3.2rem)] font-semibold leading-[0.99] tracking-[-0.04em] text-ink sm:text-[3.5rem] lg:text-[clamp(2.75rem,4.3vw,4.35rem)]">
                  Turn any YouTube video into a{" "}
                  <span className="font-serif text-[1.07em] font-normal italic tracking-[-0.02em] text-brand">
                    course you’ll finish.
                  </span>
                </h1>

                <p className="mx-auto mt-5 max-w-[34rem] animate-fade-up text-pretty text-[0.98rem] leading-relaxed text-ink-soft [animation-delay:80ms] sm:text-[1.08rem] lg:mx-0 lg:mt-6 lg:max-w-[31rem] xl:text-[1.12rem]">
                  Focused lessons, study notes, quizzes and a daily plan — built from any public YouTube video.
                  Paste a link and leave with a skill.
                </p>

                <div className="mt-6 flex animate-fade-up flex-col items-center justify-center gap-2.5 [animation-delay:160ms] sm:flex-row lg:mt-7 lg:justify-start">
                  <Link href={primaryHref} className="btn btn-primary btn-lg w-full sm:w-auto">
                    {primaryLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                  <Link href="/courses" className="btn btn-secondary btn-lg w-full sm:w-auto">
                    Browse courses
                  </Link>
                </div>

                <ul className="mt-5 flex animate-fade-up flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[0.8rem] font-medium text-ink-mute [animation-delay:220ms] lg:justify-start">
                  {["Free during beta", "No credit card", "Trophies when you finish"].map((item) => (
                    <li key={item} className="inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 text-brand" aria-hidden />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="animate-fade-in [animation-delay:120ms]">
                <HeroScene />
              </div>
            </div>
          </div>
        </section>

        {/* ───────────── How it works ───────────── */}
        <section id="how-it-works" className="scroll-mt-28 pb-12 pt-4 md:pb-16 md:pt-8">
          <div className="page-container">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow justify-center">How it works</p>
              <h2 className="mt-3 text-balance font-display text-[2rem] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[2.5rem]">
                From link to learned in{" "}
                <span className="font-serif text-[1.08em] font-normal italic text-brand">three steps.</span>
              </h2>
            </div>

            <ol className="mt-10 grid gap-5 md:mt-12 md:grid-cols-3">
              {STEPS.map((step) => (
                <li key={step.n} className="card flex flex-col p-6 shadow-soft md:p-7">
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-[2.6rem] leading-none text-brand">{step.n}</span>
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime text-on-lime">
                      <step.icon className="h-5 w-5" aria-hidden />
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-[1.3rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-[0.95rem] leading-relaxed text-ink-soft">{step.copy}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ───────────── Popular courses ───────────── */}
        <section id="courses" className="scroll-mt-28 py-10 md:py-16">
          <div className="page-container">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <p className="eyebrow">Popular courses</p>
                <h2 className="mt-3 text-balance font-display text-[2rem] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[2.5rem]">
                  Start with a course{" "}
                  <span className="font-serif text-[1.08em] font-normal italic text-brand">worth finishing.</span>
                </h2>
                <p className="mt-3 text-[0.98rem] leading-relaxed text-ink-soft">
                  Real videos from creators you trust, already split into lessons, notes and quizzes.
                </p>
                <p className="mt-2 text-[0.8rem] text-ink-mute">
                  {stats.courses} courses · {stats.lessons} lessons · {stats.quizQuestions} quiz questions, live from
                  the library.
                </p>
              </div>
              <Link href="/courses" className="btn btn-secondary btn-sm w-fit shrink-0">
                Browse all courses
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            {courses.length > 0 ? (
              <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                {courses.map((course, index) => (
                  <CourseCard key={course.id} course={course} priority={index < 3} />
                ))}
              </div>
            ) : (
              <div className="card mt-9 p-8 text-center">
                <p className="font-display text-xl font-semibold text-ink">The library is getting its shelves.</p>
                <p className="mt-2 text-ink-soft">
                  Run <code className="rounded bg-paper-2 px-1.5 py-0.5 font-mono text-[0.85em]">npm run db:setup</code>{" "}
                  to load the starter courses, or paste a YouTube link to build your own.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* ───────────── Study guides ───────────── */}
        <section id="guides" className="scroll-mt-28 pb-6 pt-2 md:pb-10 md:pt-4">
          <div className="page-container">
            <div className="rounded-[28px] border border-line bg-paper-2 px-6 py-8 md:rounded-[32px] md:px-10 md:py-9">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow">
                    <GraduationCap className="h-3.5 w-3.5 text-brand" aria-hidden />
                    Study guides
                  </p>
                  <h2 className="mt-2 text-balance font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-ink md:text-[1.7rem]">
                    Learn how to learn from{" "}
                    <span className="font-serif text-[1.08em] font-normal italic text-brand">YouTube.</span>
                  </h2>
                </div>
                <Link href="/guides" className="btn btn-ghost btn-sm w-fit shrink-0">
                  All guides
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>

              <ul className="mt-6 grid gap-x-8 gap-y-3 border-t border-line pt-5 md:grid-cols-3">
                {GUIDES.map((guide) => (
                  <li key={guide.slug} className="min-w-0">
                    <Link
                      href={`/guides/${guide.slug}`}
                      className="group text-[0.92rem] font-medium leading-snug text-ink-soft transition-colors hover:text-brand"
                    >
                      {guide.title}
                      <ArrowUpRight
                        className="ml-1 inline-block h-3.5 w-3.5 align-[-2px] text-ink-mute transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand"
                        aria-hidden
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ───────────── Bottom CTA ───────────── */}
        <section className="pt-10 md:pt-16">
          <div className="page-container">
            <div className="rounded-[32px] border border-line bg-peach px-6 py-14 text-center text-on-peach md:rounded-[40px] md:py-16">
              <div className="mx-auto max-w-2xl">
                <h2 className="text-balance font-display text-[2.1rem] font-semibold leading-[1.03] tracking-[-0.035em] sm:text-[2.8rem]">
                  Your next course is{" "}
                  <span className="font-serif text-[1.08em] font-normal italic">one link away.</span>
                </h2>
                <p className="mx-auto mt-4 max-w-lg text-pretty text-[1rem] leading-relaxed text-on-peach/80">
                  Start with a curated course or paste the YouTube tutorial you’ve been meaning to watch.
                </p>
                <div className="mt-8 flex justify-center">
                  <Link href={primaryHref} className="btn btn-primary btn-lg w-full sm:w-auto">
                    {primaryLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                </div>
                <p className="mt-4 text-[0.8rem] font-medium text-on-peach/65">
                  Free during beta · No credit card · Your notes stay private
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
