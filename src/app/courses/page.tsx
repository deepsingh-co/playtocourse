import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Compass, Link2, Search, Sparkles } from "lucide-react";
import { MarketingShell } from "@/components/marketing-shell";
import { CourseCard } from "@/components/course-card";
import { JsonLd } from "@/components/json-ld";
import { getPublicCourses } from "@/lib/queries/courses";
import { breadcrumbJsonLd, collectionPageJsonLd, DEFAULT_OG_ALT, SITE_NAME } from "@/lib/seo";
import { cn } from "@/lib/utils";

const TITLE = "Course library";
const DESCRIPTION =
  "Browse the PlayToCourse library: real YouTube courses split into focused lessons with study notes, quizzes, placement checks and a daily plan.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: ["free online courses", "YouTube courses", "video courses", "learn programming", "self-paced courses"],
  alternates: { canonical: "/courses" },
  openGraph: {
    type: "website",
    url: "/courses",
    siteName: SITE_NAME,
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: DEFAULT_OG_ALT }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: ["/og.png"],
  },
};

type SearchParams = Promise<{ q?: string | string[]; category?: string | string[] }>;

function firstValue(value: string | string[] | undefined): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0] ?? "";
  return "";
}

export default async function CoursesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = firstValue(params.q).trim().slice(0, 80);
  const category = firstValue(params.category).trim().slice(0, 40);

  const { courses, categories } = await getPublicCourses({ q: q || undefined, category: category || undefined });
  const totalInLibrary = categories.reduce((sum, c) => sum + c.count, 0);
  const filtered = Boolean(q || category);

  function categoryHref(nextCategory: string): string {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (nextCategory) sp.set("category", nextCategory);
    const qs = sp.toString();
    return qs ? `/courses?${qs}` : "/courses";
  }

  return (
    <MarketingShell>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Courses", path: "/courses" },
          ]),
          collectionPageJsonLd({
            name: `${TITLE} — ${SITE_NAME}`,
            description: DESCRIPTION,
            path: "/courses",
            items: courses.map((course) => ({
              name: course.title,
              path: `/courses/${course.slug}`,
            })),
          }),
        ]}
      />
      <div className="page-container">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow justify-center">
            <Compass className="h-3.5 w-3.5 text-brand" aria-hidden />
            Course library
          </p>
          <h1 className="mt-3 text-balance font-display text-[2.4rem] font-semibold leading-[1.02] tracking-[-0.035em] text-ink sm:text-[3.2rem]">
            Find a course worth{" "}
            <span className="font-serif text-[1.08em] font-normal italic text-brand">finishing.</span>
          </h1>
          <p className="mt-4 text-pretty text-[1.02rem] leading-relaxed text-ink-soft">
            {totalInLibrary > 0
              ? `${totalInLibrary} curated ${totalInLibrary === 1 ? "course" : "courses"} built from real, public YouTube videos — each one already split into lessons, notes and quizzes.`
              : "Curated courses built from real, public YouTube videos — each one split into lessons, notes and quizzes."}
          </p>
        </div>

        {/* Search + filters */}
        <div className="mx-auto mt-9 max-w-3xl">
          <form action="/courses" method="get" role="search" className="flex items-center gap-2 rounded-full border border-line-strong bg-card p-1.5 pl-3 shadow-soft focus-within:border-brand focus-within:ring-3 focus-within:ring-brand/20">
            <Search className="h-4.5 w-4.5 shrink-0 text-ink-mute" aria-hidden />
            <label htmlFor="course-search" className="sr-only">
              Search courses
            </label>
            <input
              id="course-search"
              name="q"
              type="search"
              defaultValue={q}
              maxLength={80}
              placeholder="Search by topic, title or creator…"
              className="min-w-0 flex-1 bg-transparent py-2 text-[0.95rem] text-ink outline-none placeholder:text-ink-mute"
            />
            {category && <input type="hidden" name="category" value={category} />}
            <button type="submit" className="btn btn-primary btn-sm shrink-0">
              Search
            </button>
          </form>

          {categories.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2" aria-label="Filter by category">
              <Link
                href={categoryHref("")}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-[0.82rem] font-semibold transition-colors",
                  !category
                    ? "border-brand bg-brand text-on-brand"
                    : "border-line bg-card text-ink-soft hover:border-line-strong hover:text-ink",
                )}
              >
                All courses
              </Link>
              {categories.map((c) => {
                const active = category === c.category;
                return (
                  <Link
                    key={c.category}
                    href={categoryHref(c.category)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.82rem] font-semibold transition-colors",
                      active
                        ? "border-brand bg-brand text-on-brand"
                        : "border-line bg-card text-ink-soft hover:border-line-strong hover:text-ink",
                    )}
                  >
                    {c.category}
                    <span className={cn("text-[0.72rem] font-bold", active ? "text-on-brand/70" : "text-ink-mute")}>
                      {c.count}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Results */}
        <div className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[0.9rem] font-medium text-ink-mute" aria-live="polite">
              {filtered ? (
                <>
                  <span className="font-semibold text-ink">{courses.length}</span>{" "}
                  {courses.length === 1 ? "course" : "courses"}
                  {q && (
                    <>
                      {" "}
                      matching “<span className="text-ink-soft">{q}</span>”
                    </>
                  )}
                  {category && (
                    <>
                      {" "}
                      in <span className="text-ink-soft">{category}</span>
                    </>
                  )}
                </>
              ) : (
                <>
                  Showing all <span className="font-semibold text-ink">{courses.length}</span>{" "}
                  {courses.length === 1 ? "course" : "courses"}
                </>
              )}
            </p>
            {filtered && (
              <Link href="/courses" className="text-[0.86rem] font-semibold text-brand link-underline">
                Clear filters
              </Link>
            )}
          </div>

          {courses.length > 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {courses.map((course, index) => (
                <CourseCard key={course.id} course={course} priority={index < 3} />
              ))}
            </div>
          ) : (
            <div className="card mt-6 flex flex-col items-center px-6 py-16 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lime text-on-lime">
                <BookOpen className="h-6 w-6" aria-hidden />
              </span>
              <h2 className="mt-5 font-display text-[1.5rem] font-semibold tracking-[-0.02em] text-ink">
                {filtered ? "No courses match that yet." : "The library is getting its shelves."}
              </h2>
              <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-ink-soft">
                {filtered
                  ? "Try a shorter search, pick another category — or turn the video you had in mind into a course yourself."
                  : "Paste a public YouTube link and PlayToCourse will shape it into lessons, notes and quizzes."}
              </p>
              <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row">
                {filtered && (
                  <Link href="/courses" className="btn btn-secondary">
                    Clear filters
                  </Link>
                )}
                <Link href="/new" className="btn btn-primary">
                  <Link2 className="h-4 w-4" aria-hidden />
                  Build a course from a link
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* CTA */}
        <section className="mt-16 md:mt-20">
          <div className="relative overflow-hidden rounded-[32px] bg-[#1b2a14] px-6 py-10 text-[#f3f5e7] md:px-12 md:py-14">
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-[#b8c85e]/20 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-[#c4b8d4]/15 blur-3xl" />
            <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <p className="eyebrow text-[#b8c85e]">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden />
                  Can’t find the video you want?
                </p>
                <h2 className="mt-3 font-display text-[1.9rem] font-semibold leading-[1.06] tracking-[-0.025em] sm:text-[2.3rem]">
                  Paste the link. We’ll build the{" "}
                  <span className="font-serif text-[1.07em] font-normal italic text-[#dde8b4]">course around it.</span>
                </h2>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-[#f3f5e7]/70">
                  Any public YouTube video becomes a private course with lessons, study notes, quizzes and a daily
                  plan. It stays visible only to you.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col">
                <Link href="/new" className="btn btn-lime">
                  <Link2 className="h-4 w-4" aria-hidden />
                  Build my own course
                </Link>
                <Link
                  href="/pricing"
                  className="btn border-white/20 bg-white/5 text-[#f3f5e7] hover:bg-white/10"
                >
                  See what’s included
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <p className="mt-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[0.84rem] text-ink-mute">
          New here?
          <Link href="/signup" className="inline-flex items-center gap-1 font-semibold text-brand link-underline">
            Create a free account
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
          to save your progress, notes and daily plan.
        </p>
      </div>
    </MarketingShell>
  );
}
