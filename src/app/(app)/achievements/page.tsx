import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CalendarDays, Compass, Sparkles, Star, Trophy } from "lucide-react";
import { getAuthUser } from "@/lib/auth/session";
import { getUserAchievements } from "@/lib/achievements";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Achievements",
  description: "Trophies, stars and happy notes for every course you finish.",
  robots: { index: false, follow: false },
};

export default async function AchievementsPage() {
  const user = await getAuthUser();
  if (!user) redirect("/login?next=/achievements");

  const achievements = await getUserAchievements(user.id);
  const totalStars = achievements.reduce((sum, item) => sum + item.stars, 0);

  return (
    <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
      <div className="mx-auto max-w-6xl">
        {/* Trophy shelf header */}
        <section className="relative overflow-hidden rounded-[32px] bg-[#1b2a14] px-6 py-8 text-[#f3f5e7] md:px-10 md:py-10">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#b8c85e]/25 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#c4b8d4]/20 blur-3xl"
          />
          <div className="relative flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="eyebrow text-[#b8c85e]">
                <Trophy className="h-3.5 w-3.5" aria-hidden />
                Trophy shelf
              </p>
              <h1 className="mt-3 text-balance font-display text-[2rem] font-semibold leading-[1.02] tracking-[-0.032em] sm:text-[2.6rem]">
                {achievements.length > 0 ? (
                  <>
                    Look at what you{" "}
                    <span className="font-serif text-[1.08em] font-normal italic text-[#dde8b4]">finished.</span>
                  </>
                ) : (
                  <>
                    Your first trophy is{" "}
                    <span className="font-serif text-[1.08em] font-normal italic text-[#dde8b4]">waiting.</span>
                  </>
                )}
              </h1>
              <p className="mt-3 max-w-xl text-[0.98rem] leading-relaxed text-[#f3f5e7]/75">
                {achievements.length > 0
                  ? "Every course you complete earns a trophy, three stars and a happy note. They stay here so you can revisit the proof of what you learned."
                  : "Finish every lesson in a course and it lands here: a trophy, three stars and a happy note to mark the moment."}
              </p>
            </div>

            {achievements.length > 0 && (
              <dl className="grid shrink-0 grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-3.5 text-center">
                  <dt className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-[#b8c85e]">Trophies</dt>
                  <dd className="mt-1.5 font-display text-[2rem] font-semibold leading-none text-white">
                    {achievements.length}
                  </dd>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-3.5 text-center">
                  <dt className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-[#b8c85e]">Stars</dt>
                  <dd className="mt-1.5 inline-flex items-center gap-1.5 font-display text-[2rem] font-semibold leading-none text-white">
                    {totalStars}
                    <Star className="h-5 w-5 fill-[#f3c969] text-[#f3c969]" aria-hidden />
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </section>

        {achievements.length > 0 ? (
          <>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {achievements.map((item) => (
                <article key={item.id} className="card flex flex-col overflow-hidden shadow-soft">
                  <div className="flex items-center justify-between gap-3 border-b border-[#ecd79c] bg-gradient-to-r from-[#fff8e3] via-[#fbf1cf] to-[#f3e2ab] px-5 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f6fadf] via-[#dde8b4] to-[#b8c85e] text-[#26330f] shadow-inner ring-2 ring-white/70">
                        <Trophy className="h-6 w-6" strokeWidth={1.8} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-[#8a6512]">
                          Achievement unlocked
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8rem] font-semibold text-[#5c4515]">
                          <span
                            className="inline-flex items-center gap-0.5"
                            role="img"
                            aria-label={`${item.stars} of ${item.stars} stars earned`}
                          >
                            {Array.from({ length: item.stars }, (_, index) => (
                              <Star key={index} className="h-4 w-4 fill-[#d99a1c] text-[#d99a1c]" aria-hidden />
                            ))}
                          </span>
                          <span aria-hidden>·</span>
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                            {formatDate(item.completedAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5 md:p-6">
                    <span className="chip w-fit">{item.courseCategory}</span>
                    <h2 className="mt-3 text-balance font-display text-[1.35rem] font-semibold leading-tight tracking-[-0.02em] text-ink">
                      <Link href={`/courses/${item.courseSlug}`} className="hover:text-brand">
                        {item.courseTitle}
                      </Link>
                    </h2>
                    <p className="mt-2.5 flex-1 text-pretty text-[0.94rem] leading-relaxed text-ink-soft">
                      {item.note}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <Link href={`/learn/${item.courseSlug}`} className="btn btn-primary btn-sm">
                        Review lessons
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                      <Link href={`/courses/${item.courseSlug}`} className="btn btn-ghost btn-sm">
                        Course details
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <aside className="mt-8 flex flex-col items-start justify-between gap-4 rounded-[24px] border border-line bg-card p-5 shadow-soft sm:flex-row sm:items-center md:p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-lime text-on-lime">
                  <Sparkles className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="font-display text-[1.1rem] font-semibold tracking-[-0.015em] text-ink">
                    Room for one more trophy?
                  </p>
                  <p className="mt-0.5 text-[0.88rem] leading-relaxed text-ink-soft">
                    Pick your next course and it will be waiting on this shelf when you finish.
                  </p>
                </div>
              </div>
              <Link href="/courses" className="btn btn-secondary btn-sm shrink-0">
                <Compass className="h-3.5 w-3.5" aria-hidden />
                Browse the library
              </Link>
            </aside>
          </>
        ) : (
          <div className="card mt-8 flex flex-col items-center px-6 py-14 text-center shadow-soft md:py-16">
            <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#f6fadf] via-[#dde8b4] to-[#b8c85e] text-[#26330f] shadow-inner ring-4 ring-card">
              <Trophy className="h-11 w-11" strokeWidth={1.8} aria-hidden />
            </span>
            <div className="mt-5 flex items-center gap-1.5" aria-hidden>
              {[0, 1, 2].map((index) => (
                <Star key={index} className="h-6 w-6 fill-line-strong text-line-strong" />
              ))}
            </div>
            <h2 className="mt-4 text-balance font-display text-[1.5rem] font-semibold tracking-[-0.025em] text-ink">
              No trophies yet — your first finish is the hardest.
            </h2>
            <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-ink-soft">
              Open a course and complete every lesson (skipping what you already know with a placement check counts).
              The moment you finish, a trophy, three stars and a happy note land here.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/courses" className="btn btn-primary">
                <Compass className="h-4 w-4" aria-hidden />
                Browse the library
              </Link>
              <Link href="/dashboard" className="btn btn-secondary">
                Back to Today
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
