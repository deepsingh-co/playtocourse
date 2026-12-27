import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Info,
  Link2,
  ListChecks,
  Lock,
  NotebookPen,
  Play,
  Sparkles,
  Target,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { JsonLd } from "@/components/json-ld";
import { GUIDES } from "@/content/guides";
import { getAuthUser } from "@/lib/auth/session";
import { getCourseDetail, getUserCoursesOverview } from "@/lib/queries/courses";
import { breadcrumbJsonLd, courseJsonLd, SITE_NAME } from "@/lib/seo";
import { cn, formatDuration } from "@/lib/utils";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getCourseDetail(slug);
  if (!detail) return { title: "Course not found" };
  const { course } = detail;
  const title = course.title;
  const description = course.subtitle || course.description.slice(0, 160);
  const canonical = `/courses/${course.slug}`;
  const isPublic = Boolean(course.isPublic);
  return {
    title,
    description,
    keywords: isPublic
      ? [course.title, course.category, course.level, course.channelTitle, "free video course", "YouTube course"]
      : undefined,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      siteName: SITE_NAME,
      title: `${title} · ${SITE_NAME}`,
      description,
      images: [{ url: course.thumbnailUrl, width: 1280, height: 720, alt: `Video thumbnail for ${title}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · ${SITE_NAME}`,
      description,
      images: [course.thumbnailUrl],
    },
    robots: isPublic
      ? {
          index: true,
          follow: true,
          googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
        }
      : { index: false, follow: false },
  };
}

export default async function CourseDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const user = await getAuthUser();
  const detail = await getCourseDetail(slug, user?.id ?? null);
  if (!detail) notFound();

  const { course, modules, lessonCount, quizCount, placementCount, totalLessonSeconds } = detail;

  const overview = user ? (await getUserCoursesOverview(user.id)).find((o) => o.course.id === course.id) : undefined;
  const learnHref = overview?.enrolled && overview.nextLesson
    ? `/learn/${course.slug}?lesson=${overview.nextLesson.id}`
    : `/learn/${course.slug}`;
  const isFinished = Boolean(overview?.enrolled && overview.remainingCount === 0);

  const signupNext = encodeURIComponent(`/learn/${course.slug}`);
  const primaryHref = user ? learnHref : `/signup?next=${signupNext}`;
  const primaryLabel = !user
    ? "Start learning — it’s free"
    : isFinished
      ? "Review this course"
      : overview?.enrolled
        ? overview.completedCount > 0 || overview.skippedCount > 0
          ? "Continue learning"
          : "Start course"
        : "Start course";

  const watchUrl = `https://www.youtube.com/watch?v=${course.youtubeId}`;
  const isGuide = course.source === "guide";

  const lessonNumbers = new Map<string, number>();
  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      lessonNumbers.set(lesson.id, lessonNumbers.size + 1);
    }
  }

  const teaches = modules
    .flatMap((module) => module.lessons.map((lesson) => lesson.title))
    .slice(0, 10);

  return (
    <div id="top" className="relative flex min-h-dvh flex-col overflow-x-clip">
      {course.isPublic && (
        <JsonLd
          data={[
            courseJsonLd({
              slug: course.slug,
              title: course.title,
              description: course.description || course.subtitle || `A free video course based on ${course.title}.`,
              level: course.level,
              category: course.category,
              thumbnailUrl: course.thumbnailUrl,
              channelTitle: course.channelTitle,
              youtubeId: course.youtubeId,
              createdAt: course.createdAt,
              updatedAt: course.updatedAt,
              totalLessonSeconds: totalLessonSeconds || course.durationSeconds,
              lessonCount,
              quizCount,
              teaches,
            }),
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Courses", path: "/courses" },
              { name: course.title, path: `/courses/${course.slug}` },
            ]),
          ]}
        />
      )}
      <SiteHeader signedIn={Boolean(user)} />

      <main id="main" className="flex-1 pb-4 pt-28 md:pt-36">
        <div className="page-container">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[0.84rem] font-medium text-ink-mute">
            <Link href="/courses" className="inline-flex items-center gap-1 rounded-full px-1.5 py-1 transition-colors hover:text-ink">
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
              Library
            </Link>
            <span aria-hidden>/</span>
            <span className="text-ink-soft">{course.category}</span>
          </nav>

          <section className="mt-6 grid grid-cols-1 items-start gap-9 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)] lg:gap-12">
            <div className="animate-fade-up">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip border-transparent bg-lime text-on-lime">{course.category}</span>
                <span className="chip">{course.level}</span>
                {isGuide && <span className="chip border-transparent bg-peach text-on-peach">Guide mode</span>}
                {!course.isPublic && (
                  <span className="chip">
                    <Lock className="h-3 w-3" aria-hidden />
                    Private to you
                  </span>
                )}
              </div>

              <h1 className="mt-4 text-balance font-display text-[2.1rem] font-semibold leading-[1.03] tracking-[-0.035em] text-ink sm:text-[2.8rem]">
                {course.title}
              </h1>
              {course.subtitle && (
                <p className="mt-4 text-pretty text-[1.06rem] leading-relaxed text-ink-soft">{course.subtitle}</p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.88rem] font-medium text-ink-mute">
                <span className="inline-flex items-center gap-2 text-ink-soft">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[0.62rem] font-bold text-on-brand">
                    {course.channelTitle.trim().slice(0, 1).toUpperCase() || "Y"}
                  </span>
                  {course.channelTitle}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Play className="h-3.5 w-3.5" aria-hidden />
                  {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden />
                  {formatDuration(totalLessonSeconds || course.durationSeconds)} of video
                </span>
                {quizCount > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <ListChecks className="h-3.5 w-3.5" aria-hidden />
                    {quizCount} quiz {quizCount === 1 ? "question" : "questions"}
                  </span>
                )}
              </div>

              {course.description && (
                <p className="mt-6 max-w-xl text-[0.98rem] leading-relaxed text-ink-soft">{course.description}</p>
              )}

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link href={primaryHref} className="btn btn-primary btn-lg">
                  {primaryLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                {placementCount > 0 && user && (
                  <Link href={`/learn/${course.slug}/placement`} className="btn btn-secondary btn-lg">
                    <Target className="h-4 w-4 text-brand" aria-hidden />
                    Take placement test
                  </Link>
                )}
              </div>

              {!user && (
                <p className="mt-4 text-[0.86rem] text-ink-mute">
                  Already have an account?{" "}
                  <Link
                    href={`/login?next=${encodeURIComponent(`/learn/${course.slug}`)}`}
                    className="font-semibold text-ink link-underline"
                  >
                    Sign in to start
                  </Link>
                </p>
              )}

              {overview?.enrolled && (
                <div className="mt-6 max-w-md rounded-2xl border border-line bg-card p-4 shadow-soft">
                  <div className="flex items-center justify-between gap-3 text-[0.86rem]">
                    <span className="font-semibold text-ink">Your progress</span>
                    <span className="font-semibold text-ink-soft">{overview.percent}%</span>
                  </div>
                  <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-paper-2">
                    <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${Math.max(overview.percent, 2)}%` }} />
                  </div>
                  <p className="mt-2 text-[0.8rem] text-ink-mute">
                    {overview.completedCount} of {overview.totalLessons - overview.skippedCount} lessons complete
                    {overview.skippedCount > 0 && ` · ${overview.skippedCount} skipped by placement`}
                  </p>
                </div>
              )}

              <ul className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.82rem] font-medium text-ink-mute">
                {["Free during beta", "No credit card", "Videos play from YouTube"].map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-brand" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Cover */}
            <div className="relative animate-fade-up [animation-delay:100ms]">
              <div className="relative aspect-video overflow-hidden rounded-[26px] border border-line bg-paper-2 shadow-lift">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={course.thumbnailUrl}
                  alt={`Video thumbnail for ${course.title}`}
                  className="h-full w-full object-cover"
                  fetchPriority="high"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />
                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full bg-black/65 px-3 py-1.5 text-[0.78rem] font-semibold text-white backdrop-blur-sm">
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden />
                    {formatDuration(course.durationSeconds)} source video
                  </span>
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1.5 text-[0.78rem] font-semibold text-[#1B240C] shadow-sm backdrop-blur transition-colors hover:bg-white"
                  >
                    Watch on YouTube
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  </a>
                </div>
              </div>

              {isGuide && (
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-line bg-peach/70 p-4 text-[0.86rem] leading-relaxed text-on-peach">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <p>
                    <strong className="font-semibold">Guide mode.</strong>{" "}
                    {course.generationNote ||
                      "AI-written notes and quizzes are not enabled on this server, so this course is split by chapters or time slices."}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Curriculum + sidebar */}
          <section className="mt-14 grid grid-cols-1 items-start gap-8 lg:mt-20 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-10">
            <div>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">Curriculum</p>
                  <h2 className="mt-2 font-display text-[1.75rem] font-semibold tracking-[-0.025em] text-ink sm:text-[2.05rem]">
                    {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"},{" "}
                    <span className="font-serif text-[1.07em] font-normal italic text-brand">one clear path.</span>
                  </h2>
                </div>
                <p className="text-[0.84rem] font-medium text-ink-mute">
                  {formatDuration(totalLessonSeconds)} total
                </p>
              </div>

              <div className="mt-6 space-y-4">
                {modules.map((module, moduleIndex) => (
                  <details key={module.id} open className="group card overflow-hidden shadow-soft">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden md:px-6">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-lime text-[0.8rem] font-bold text-on-lime">
                          {String(moduleIndex + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-ink-mute">
                            Module {moduleIndex + 1}
                          </p>
                          <h3 className="truncate font-display text-[1.08rem] font-semibold tracking-[-0.01em] text-ink">
                            {module.title}
                          </h3>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="hidden text-[0.8rem] font-medium text-ink-mute sm:inline">
                          {module.lessons.length} {module.lessons.length === 1 ? "lesson" : "lessons"} ·{" "}
                          {formatDuration(module.lessons.reduce((sum, l) => sum + l.durationSeconds, 0))}
                        </span>
                        <svg
                          viewBox="0 0 16 16"
                          className="h-4 w-4 text-ink-mute transition-transform duration-200 group-open:rotate-180"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden
                        >
                          <path d="M4 6l4 4 4-4" />
                        </svg>
                      </div>
                    </summary>
                    <ol className="border-t border-line">
                      {module.lessons.map((lesson) => {
                        return (
                          <li
                            key={lesson.id}
                            className="flex items-center gap-3.5 border-b border-line px-5 py-3.5 last:border-b-0 md:px-6"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-paper-2 text-[0.76rem] font-bold text-ink-soft">
                              {lessonNumbers.get(lesson.id) ?? lesson.position + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[0.94rem] font-semibold text-ink">{lesson.title}</p>
                              <p className="mt-0.5 line-clamp-1 text-[0.8rem] text-ink-mute">{lesson.summary}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2 text-[0.78rem] font-medium text-ink-mute">
                              {lesson.quizCount > 0 && (
                                <span className="hidden items-center gap-1 rounded-full bg-paper-2 px-2 py-0.5 text-[0.72rem] font-semibold text-ink-soft sm:inline-flex">
                                  <ListChecks className="h-3 w-3" aria-hidden />
                                  {lesson.quizCount}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="h-3.5 w-3.5" aria-hidden />
                                {formatDuration(lesson.durationSeconds)}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </details>
                ))}
              </div>
            </div>

            <aside className="space-y-5 lg:sticky lg:top-28">
              <div className="card p-6 shadow-soft md:p-7">
                <p className="eyebrow">
                  <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
                  Inside every course
                </p>
                <ul className="mt-4 space-y-3.5">
                  {[
                    {
                      icon: Play,
                      title: "Focused video lessons",
                      copy: "The right slice of the video, in order — no scrubbing a timeline to find your place.",
                    },
                    {
                      icon: BookOpen,
                      title: "Study notes for every lesson",
                      copy: "A plain-English summary, key points and key terms you can read instead of rewatching.",
                    },
                    ...(quizCount > 0
                      ? [
                          {
                            icon: ListChecks,
                            title: `${quizCount} recall checks`,
                            copy: "Graded on the server, with an explanation and a replay link to the exact second.",
                          },
                        ]
                      : []),
                    ...(placementCount > 0
                      ? [
                          {
                            icon: Target,
                            title: "A placement check",
                            copy: `${placementCount} quick questions that let you skip lessons you already know.`,
                          },
                        ]
                      : []),
                    {
                      icon: NotebookPen,
                      title: "Timestamped notes",
                      copy: "Jot thoughts while you watch; each one is saved to the exact second and lesson.",
                    },
                    {
                      icon: CalendarDays,
                      title: "A daily plan that fits",
                      copy: "Tell us your pace and Today tells you exactly what to watch next.",
                    },
                  ].map((item) => (
                    <li key={item.title} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-paper-2 text-brand">
                        <item.icon className="h-4 w-4" aria-hidden />
                      </span>
                      <div>
                        <p className="text-[0.92rem] font-semibold text-ink">{item.title}</p>
                        <p className="mt-0.5 text-[0.84rem] leading-relaxed text-ink-soft">{item.copy}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card bg-paper-2 p-6">
                <p className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-ink-mute">About the source</p>
                <p className="mt-2.5 text-[0.9rem] leading-relaxed text-ink-soft">
                  This course is built around a public video by <strong className="font-semibold text-ink">{course.channelTitle}</strong>{" "}
                  on YouTube. The video stays hosted on YouTube and all credit belongs to its creator — PlayToCourse
                  only adds the lessons, notes and plan around it.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    <Link2 className="h-3.5 w-3.5 text-brand" aria-hidden />
                    View original video
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  </a>
                </div>
                {course.generationNote && !isGuide && (
                  <p className="mt-4 flex items-start gap-2 border-t border-line pt-4 text-[0.8rem] leading-relaxed text-ink-mute">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
                    {course.generationNote}
                  </p>
                )}
              </div>

              {course.isPublic && (
                <div className="card p-6 shadow-soft">
                  <p className="eyebrow">
                    <BookOpen className="h-3.5 w-3.5 text-brand" aria-hidden />
                    Study guides
                  </p>
                  <p className="mt-2.5 text-[0.86rem] leading-relaxed text-ink-soft">
                    Free, practical reads on finishing what you start.
                  </p>
                  <ul className="mt-4 space-y-1">
                    {GUIDES.map((guide) => (
                      <li key={guide.slug}>
                        <Link
                          href={`/guides/${guide.slug}`}
                          className="group -mx-2 flex items-start gap-2.5 rounded-xl px-2 py-2 transition-colors hover:bg-paper-2"
                        >
                          <ArrowRight
                            className="mt-1 h-3.5 w-3.5 shrink-0 text-brand transition-transform group-hover:translate-x-0.5"
                            aria-hidden
                          />
                          <span className="min-w-0">
                            <span className="block text-[0.88rem] font-semibold leading-snug text-ink transition-colors group-hover:text-brand">
                              {guide.title}
                            </span>
                            <span className="mt-0.5 block text-[0.76rem] text-ink-mute">
                              {guide.readingMinutes} min read
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Link
                href="/new"
                className={cn(
                  "group flex items-center gap-4 rounded-[24px] border border-dashed border-line-strong bg-card p-5 transition-colors hover:border-brand hover:bg-paper-2",
                )}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-lime text-on-lime">
                  <Link2 className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.94rem] font-semibold text-ink">Have another video in mind?</span>
                  <span className="mt-0.5 block text-[0.84rem] text-ink-soft">
                    Paste a YouTube link and build a private course around it.
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-ink-mute transition-transform group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
              </Link>
            </aside>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
