import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  CircleCheck,
  Clock,
  Compass,
  Link2,
  ListChecks,
  Lock,
  NotebookPen,
  Play,
  Plus,
  Sparkles,
  Star,
  Target,
  Trophy,
} from "lucide-react";
import { getAuthUser } from "@/lib/auth/session";
import { getDashboardData } from "@/lib/queries/courses";
import { cn, formatDate, formatDuration, greeting, pluralize } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Today",
  description: "Your daily study plan, courses in progress and weekly momentum.",
  robots: { index: false, follow: false },
};

function weekdayNarrow(dateKey: string, long = false): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, (m ?? 1) - 1, d ?? 1);
  return date.toLocaleDateString("en-US", long ? { weekday: "long" } : { weekday: "narrow" });
}

export default async function DashboardPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login?next=/dashboard");

  const data = await getDashboardData(user.id, user.dailyMinutes);
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const dateLabel = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  const enrolledCourses = data.overviews.filter((o) => o.enrolled);
  const activeCourses = enrolledCourses.filter((o) => o.remainingCount > 0);
  const completedCourses = enrolledCourses.filter((o) => o.remainingCount === 0);
  const plannedMinutes = Math.round(data.plannedSeconds / 60);
  const planPercent = Math.min(100, Math.round((data.plannedSeconds / (data.dailyMinutes * 60)) * 100));
  const lessonCountToday = data.todayPlan.length;
  const totalLessonsLeft = activeCourses.reduce((sum, o) => sum + o.remainingCount, 0);
  const accuracy = data.quizStats.total > 0 ? Math.round((data.quizStats.correct / data.quizStats.total) * 100) : null;
  const maxActivity = Math.max(1, ...data.activityLast7Days.map((d) => d.count));
  const weekTotal = data.activityLast7Days.reduce((sum, d) => sum + d.count, 0);
  const activeDays = data.activityLast7Days.filter((d) => d.count > 0).length;
  const lastIndex = data.activityLast7Days.length - 1;

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
      <div className="mx-auto max-w-6xl">
        {/* Greeting header */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">
              <CalendarDays className="h-3.5 w-3.5 text-brand" aria-hidden />
              Today · {dateLabel}
            </p>
            <h1 className="mt-2.5 text-balance font-display text-[2rem] font-semibold leading-[1.02] tracking-[-0.032em] text-ink sm:text-[2.55rem]">
              {greeting()}, {firstName}.{" "}
              <span className="font-serif text-[1.07em] font-normal italic text-brand">
                {lessonCountToday > 0 ? "Here’s today’s plan." : "What will you learn today?"}
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-[0.96rem] leading-relaxed text-ink-soft">
              {lessonCountToday > 0
                ? `About ${plannedMinutes} ${pluralize(plannedMinutes, "minute")} today — ${lessonCountToday} ${pluralize(lessonCountToday, "lesson")} picked for your ${data.dailyMinutes}-minute pace.`
                : activeCourses.length === 0
                  ? "Start a course from the library or turn a YouTube video into one. Your plan will appear here."
                  : "You’re all caught up for today. Add another course or come back tomorrow — no streaks to lose."}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link href="/courses" className="btn btn-secondary btn-sm">
              <Compass className="h-4 w-4" aria-hidden />
              Browse library
            </Link>
            <Link href="/new" className="btn btn-primary btn-sm">
              <Plus className="h-4 w-4" aria-hidden />
              New course
            </Link>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          {/* ───────── Left column ───────── */}
          <div className="space-y-8">
            {/* Today's plan */}
            <section className="card overflow-hidden shadow-soft" aria-labelledby="todays-plan">
              <div className="relative border-b border-line bg-paper-2 px-5 py-5 md:px-7 md:py-6">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-lime/80 blur-2xl"
                />
                <div className="relative flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand text-on-brand">
                      <Target className="h-5 w-5" aria-hidden />
                    </span>
                    <div>
                      <h2 id="todays-plan" className="font-display text-[1.25rem] font-semibold tracking-[-0.02em] text-ink">
                        Today’s plan
                      </h2>
                      <p className="text-[0.82rem] text-ink-mute">
                        {lessonCountToday > 0
                          ? `${lessonCountToday} ${pluralize(lessonCountToday, "lesson")} · ${formatDuration(data.plannedSeconds)}`
                          : data.dailyMinutes >= 60
                            ? `Pace: ${Math.floor(data.dailyMinutes / 60)}h${data.dailyMinutes % 60 ? ` ${data.dailyMinutes % 60}m` : ""} a day`
                            : `Pace: ${data.dailyMinutes} min a day`}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/settings"
                    className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-[0.78rem] font-semibold text-ink-soft transition-colors hover:border-line-strong hover:text-ink"
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden />
                    {data.dailyMinutes} min/day
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>

                {lessonCountToday > 0 && (
                  <div className="relative mt-5">
                    <div className="flex items-center justify-between text-[0.78rem] font-medium text-ink-mute">
                      <span>
                        {plannedMinutes} of {data.dailyMinutes} min planned
                      </span>
                      <span>{planPercent}%</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-card shadow-inner">
                      <div
                        className="h-full rounded-full bg-brand transition-[width] duration-700"
                        style={{ width: `${Math.max(planPercent, 3)}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {lessonCountToday > 0 ? (
                <>
                  <ol className="divide-y divide-line">
                    {data.todayPlan.map((item, index) => (
                      <li key={`${item.course.id}-${item.lesson.id}`}>
                        <Link
                          href={`/learn/${item.course.slug}?lesson=${item.lesson.id}`}
                          className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-paper-2 md:px-7"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-paper-2 text-[0.82rem] font-bold text-ink-soft transition-colors group-hover:border-brand group-hover:bg-brand group-hover:text-on-brand">
                            {index + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 text-[0.74rem] font-semibold uppercase tracking-[0.08em] text-ink-mute">
                              <span className="truncate normal-case tracking-normal">{item.course.title}</span>
                            </span>
                            <span className="mt-0.5 block truncate text-[0.98rem] font-semibold text-ink">
                              {item.lesson.title}
                            </span>
                          </span>
                          <span className="hidden shrink-0 items-center gap-1.5 text-[0.8rem] font-medium text-ink-mute sm:inline-flex">
                            <Clock className="h-3.5 w-3.5" aria-hidden />
                            {formatDuration(item.lesson.durationSeconds)}
                          </span>
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lime text-on-lime transition-transform group-hover:scale-105">
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper-2/60 px-5 py-3.5 text-[0.82rem] md:px-7">
                    <span className="inline-flex items-center gap-2 text-ink-soft">
                      {data.completedToday > 0 ? (
                        <>
                          <CircleCheck className="h-4 w-4 text-brand" aria-hidden />
                          <span>
                            <strong className="font-semibold text-ink">{data.completedToday}</strong>{" "}
                            {pluralize(data.completedToday, "lesson")} finished today — nicely done.
                          </span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4 text-brand" aria-hidden />
                          <span>Start with lesson one. One focused session is enough for today.</span>
                        </>
                      )}
                    </span>
                    {totalLessonsLeft > 0 && (
                      <span className="text-[0.78rem] font-medium text-ink-mute">
                        {totalLessonsLeft} {pluralize(totalLessonsLeft, "lesson")} left across {activeCourses.length}{" "}
                        {pluralize(activeCourses.length, "course")}
                      </span>
                    )}
                  </div>
                </>
              ) : activeCourses.length === 0 ? (
                <div className="px-5 py-10 text-center md:px-7">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lime text-on-lime">
                    <BookOpen className="h-6 w-6" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-[1.35rem] font-semibold tracking-[-0.02em] text-ink">
                    Your first course is one click away.
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-[0.93rem] leading-relaxed text-ink-soft">
                    Pick a curated course from the library, or paste a YouTube link and we’ll split it into lessons,
                    notes and quizzes for you.
                  </p>
                  <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Link href="/courses" className="btn btn-primary">
                      <Compass className="h-4 w-4" aria-hidden />
                      Browse the library
                    </Link>
                    <Link href="/new" className="btn btn-secondary">
                      <Link2 className="h-4 w-4 text-brand" aria-hidden />
                      Paste a YouTube link
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="px-5 py-9 text-center md:px-7">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-success-bg text-success">
                    <Check className="h-6 w-6" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-display text-[1.3rem] font-semibold tracking-[-0.02em] text-ink">
                    Nothing left on today’s plan.
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-[0.93rem] leading-relaxed text-ink-soft">
                    Every lesson in your active courses is done or was skipped by placement. Add another course to
                    keep the momentum going.
                  </p>
                  <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Link href="/courses" className="btn btn-primary">
                      <Compass className="h-4 w-4" aria-hidden />
                      Find another course
                    </Link>
                    <Link href="/settings" className="btn btn-secondary">
                      Adjust daily pace
                    </Link>
                  </div>
                </div>
              )}
            </section>

            {/* Continue learning / My courses */}
            {data.overviews.length > 0 && (
              <section aria-labelledby="my-courses">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 id="my-courses" className="font-display text-[1.5rem] font-semibold tracking-[-0.025em] text-ink">
                      {activeCourses.length > 0 ? "Continue learning" : "My courses"}
                    </h2>
                    <p className="mt-1 text-[0.88rem] text-ink-mute">
                      {enrolledCourses.length > 0
                        ? `${enrolledCourses.length} ${pluralize(enrolledCourses.length, "course")} in your plan${
                            completedCourses.length > 0 ? ` · ${completedCourses.length} completed` : ""
                          }`
                        : "Courses you build live here."}
                    </p>
                  </div>
                  <Link href="/courses" className="hidden text-[0.86rem] font-semibold text-brand link-underline sm:inline">
                    Add a course
                  </Link>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  {data.overviews.map((overview) => {
                    const { course, nextLesson, percent } = overview;
                    const done = overview.remainingCount === 0 && overview.enrolled;
                    const href = nextLesson
                      ? `/learn/${course.slug}?lesson=${nextLesson.id}`
                      : `/courses/${course.slug}`;
                    return (
                      <article key={course.id} className="card group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift">
                        <Link href={`/courses/${course.slug}`} className="relative block aspect-[16/8.4] overflow-hidden bg-paper-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={course.thumbnailUrl}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/0 to-black/0" />
                          <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[0.7rem] font-semibold text-[#1B240C] backdrop-blur">
                            {course.category}
                          </span>
                          {done ? (
                            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#dde8b4] px-2.5 py-1 text-[0.7rem] font-bold text-[#2b3a11]">
                              <Check className="h-3 w-3" aria-hidden />
                              Completed
                            </span>
                          ) : !course.isPublic ? (
                            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[0.7rem] font-semibold text-white backdrop-blur">
                              <Lock className="h-3 w-3" aria-hidden />
                              Private
                            </span>
                          ) : null}
                        </Link>

                        <div className="flex flex-1 flex-col p-5">
                          <h3 className="line-clamp-2 font-display text-[1.08rem] font-semibold leading-snug tracking-[-0.015em] text-ink">
                            <Link href={`/courses/${course.slug}`} className="hover:text-brand">
                              {course.title}
                            </Link>
                          </h3>

                          <div className="mt-3 flex items-center justify-between gap-3 text-[0.8rem] font-medium text-ink-mute">
                            <span>
                              {overview.completedCount} of {Math.max(overview.totalLessons - overview.skippedCount, 0)}{" "}
                              lessons
                              {overview.skippedCount > 0 && ` · ${overview.skippedCount} skipped`}
                            </span>
                            <span className="font-semibold text-ink-soft">{percent}%</span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-2">
                            <div
                              className={cn("h-full rounded-full transition-[width] duration-700", done ? "bg-success" : "bg-brand")}
                              style={{ width: `${percent === 0 ? 2 : percent}%` }}
                            />
                          </div>

                          <p className="mt-4 line-clamp-1 text-[0.84rem] text-ink-soft">
                            {done ? (
                              <span className="inline-flex items-center gap-1.5 text-success">
                                <CircleCheck className="h-4 w-4" aria-hidden />
                                Course complete — revisit any lesson any time.
                              </span>
                            ) : nextLesson ? (
                              <>
                                <span className="text-ink-mute">Next: </span>
                                <span className="font-semibold text-ink">{nextLesson.title}</span>
                              </>
                            ) : (
                              <span className="text-ink-mute">Open the course to choose a lesson.</span>
                            )}
                          </p>

                          <div className="mt-4 flex items-center justify-between gap-3 pt-1">
                            <Link href={href} className="btn btn-primary btn-sm">
                              <Play className="h-3.5 w-3.5 fill-current" aria-hidden />
                              {done ? "Review lessons" : overview.enrolled ? "Continue" : "Start course"}
                            </Link>
                            {nextLesson && (
                              <span className="inline-flex items-center gap-1 text-[0.8rem] font-medium text-ink-mute">
                                <Clock className="h-3.5 w-3.5" aria-hidden />
                                {formatDuration(nextLesson.durationSeconds)}
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* ───────── Right column ───────── */}
          <aside className="space-y-5">
            {/* Trophy shelf */}
            <section className="card overflow-hidden shadow-soft" aria-labelledby="trophy-shelf-title">
              <div className="relative overflow-hidden bg-[#1b2a14] px-5 py-5 text-[#f3f5e7] md:px-6">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-[#b8c85e]/25 blur-2xl"
                />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="eyebrow text-[#b8c85e]">
                      <Trophy className="h-3.5 w-3.5" aria-hidden />
                      Trophy shelf
                    </p>
                    <h2
                      id="trophy-shelf-title"
                      className="mt-2 font-display text-[1.3rem] font-semibold leading-tight tracking-[-0.02em]"
                    >
                      {data.achievements.length > 0
                        ? `${data.achievements.length} ${pluralize(data.achievements.length, "trophy", "trophies")} earned`
                        : "Your shelf is ready"}
                    </h2>
                    <p className="mt-1 text-[0.82rem] leading-relaxed text-[#f3f5e7]/70">
                      {data.achievements.length > 0
                        ? `${data.totalStars} stars collected. Finish another course to add to it.`
                        : "Finish every lesson in a course to earn a trophy, stars and a happy note."}
                    </p>
                  </div>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#dde8b4] text-[#1f2a0f]">
                    <Trophy className="h-5 w-5" aria-hidden />
                  </span>
                </div>
              </div>

              {data.achievements.length > 0 ? (
                <div className="space-y-3 p-4 md:p-5">
                  {data.achievements.slice(0, 3).map((item) => (
                    <article key={item.id} className="rounded-2xl border border-line bg-paper-2/60 p-3.5">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f6fadf] via-[#dde8b4] to-[#b8c85e] text-[#26330f] shadow-inner">
                          <Trophy className="h-[18px] w-[18px]" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="line-clamp-2 font-display text-[0.98rem] font-semibold leading-snug tracking-[-0.01em] text-ink">
                            <Link href={`/courses/${item.courseSlug}`} className="hover:text-brand">
                              {item.courseTitle}
                            </Link>
                          </h3>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.74rem] font-medium text-ink-mute">
                            <span
                              className="inline-flex items-center gap-0.5"
                              role="img"
                              aria-label={`${item.stars} of ${item.stars} stars earned`}
                            >
                              {Array.from({ length: item.stars }, (_, index) => (
                                <Star
                                  key={index}
                                  className="h-3.5 w-3.5 fill-[#e7b84a] text-[#d99a1c]"
                                  aria-hidden
                                />
                              ))}
                            </span>
                            <span aria-hidden>·</span>
                            <span>{formatDate(item.completedAt)}</span>
                          </div>
                        </div>
                      </div>
                      <p className="mt-2.5 text-[0.82rem] leading-relaxed text-ink-soft">{item.note}</p>
                    </article>
                  ))}
                  <Link href="/achievements" className="btn btn-secondary btn-sm w-full">
                    View all achievements
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                  </Link>
                </div>
              ) : (
                <div className="p-4 md:p-5">
                  {activeCourses.length > 0 ? (
                    <Link
                      href={`/learn/${activeCourses[0].course.slug}${
                        activeCourses[0].nextLesson ? `?lesson=${activeCourses[0].nextLesson.id}` : ""
                      }`}
                      className="btn btn-primary btn-sm w-full"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" aria-hidden />
                      Continue learning
                    </Link>
                  ) : (
                    <Link href="/courses" className="btn btn-primary btn-sm w-full">
                      <Compass className="h-3.5 w-3.5" aria-hidden />
                      Find a course to finish
                    </Link>
                  )}
                  <p className="mt-2.5 text-center text-[0.76rem] leading-snug text-ink-mute">
                    Every finished course earns a trophy, three stars and a note of congratulations.
                  </p>
                </div>
              )}
            </section>

            {/* Weekly activity */}
            <section className="card p-5 shadow-soft md:p-6" aria-labelledby="week-title">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 id="week-title" className="font-display text-[1.15rem] font-semibold tracking-[-0.015em] text-ink">
                    This week
                  </h2>
                  <p className="mt-0.5 text-[0.8rem] text-ink-mute">
                    {weekTotal > 0
                      ? `${weekTotal} ${pluralize(weekTotal, "lesson")} finished · ${activeDays} active ${pluralize(activeDays, "day")}`
                      : "Lessons you finish will show up here."}
                  </p>
                </div>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lime text-on-lime">
                  <CalendarDays className="h-4 w-4" aria-hidden />
                </span>
              </div>

              <div className="mt-5 flex h-36 items-end gap-2">
                {data.activityLast7Days.map((day, index) => {
                  const isToday = index === lastIndex;
                  const heightPct = day.count === 0 ? 0 : Math.max(14, Math.round((day.count / maxActivity) * 100));
                  return (
                    <div key={day.date} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                      <span className="text-[0.68rem] font-semibold tabular-nums text-ink-mute">
                        {day.count > 0 ? day.count : ""}
                      </span>
                      <div className="flex h-[88px] w-full items-end justify-center">
                        {day.count === 0 ? (
                          <span className="h-1.5 w-full rounded-full bg-paper-2 ring-1 ring-line" />
                        ) : (
                          <span
                            title={`${weekdayNarrow(day.date, true)}: ${day.count} ${pluralize(day.count, "lesson")}`}
                            className={cn(
                              "w-full origin-bottom animate-bar rounded-lg",
                              isToday ? "bg-brand" : "bg-lime ring-1 ring-brand/10",
                            )}
                            style={{ height: `${heightPct}%`, animationDelay: `${index * 55}ms` }}
                          />
                        )}
                      </div>
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full text-[0.7rem] font-bold",
                          isToday ? "bg-ink text-paper" : "text-ink-mute",
                        )}
                      >
                        {weekdayNarrow(day.date)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Small stats */}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <section className="card p-5 shadow-soft" aria-labelledby="quiz-stat">
                <div className="flex items-center justify-between">
                  <h2 id="quiz-stat" className="text-[0.82rem] font-semibold text-ink-soft">
                    Quiz accuracy
                  </h2>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-peach text-on-peach">
                    <ListChecks className="h-4 w-4" aria-hidden />
                  </span>
                </div>
                {accuracy !== null ? (
                  <>
                    <p className="mt-3 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] text-ink">
                      {accuracy}%
                    </p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper-2">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(accuracy, 3)}%` }} />
                    </div>
                    <p className="mt-2.5 text-[0.78rem] leading-snug text-ink-mute">
                      {data.quizStats.correct} of {data.quizStats.total} correct across {data.quizStats.attempts}{" "}
                      {pluralize(data.quizStats.attempts, "attempt")}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-3 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] text-ink-mute">
                      —
                    </p>
                    <p className="mt-2.5 text-[0.8rem] leading-snug text-ink-mute">
                      No quiz attempts yet. Each lesson quiz checks what stuck.
                    </p>
                  </>
                )}
              </section>

              <section className="card flex flex-col p-5 shadow-soft" aria-labelledby="notes-stat">
                <div className="flex items-center justify-between">
                  <h2 id="notes-stat" className="text-[0.82rem] font-semibold text-ink-soft">
                    My notes
                  </h2>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-paper-2 text-brand">
                    <NotebookPen className="h-4 w-4" aria-hidden />
                  </span>
                </div>
                <p className="mt-3 font-display text-[2rem] font-semibold leading-none tracking-[-0.03em] text-ink">
                  {data.noteCount}
                </p>
                <p className="mt-2.5 text-[0.78rem] leading-snug text-ink-mute">
                  {data.noteCount === 0
                    ? "Jot a thought while you watch — it’s saved to the exact second."
                    : `${pluralize(data.noteCount, "note")} pinned to the moment you wrote ${data.noteCount === 1 ? "it" : "them"}.`}
                </p>
                <Link href="/notes" className="mt-4 inline-flex w-fit items-center gap-1 text-[0.84rem] font-semibold text-brand link-underline">
                  Open my notes
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </section>
            </div>

            {/* Calm reminder */}
            <div className="rounded-[24px] bg-[#1b2a14] p-5 text-[#f3f5e7] md:p-6">
              <p className="eyebrow text-[#b8c85e]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                A gentle reminder
              </p>
              <p className="mt-3 text-[0.93rem] leading-relaxed text-[#f3f5e7]/85">
                You don’t have to finish everything today. Open one lesson, give it your full attention, and write down
                one thing you want to remember.
              </p>
              <p className="mt-3 text-[0.82rem] text-[#f3f5e7]/55">
                Missed a few days? Your plan recalculates without guilt.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
