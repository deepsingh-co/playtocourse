import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Compass, Info, Link2, ShieldCheck, Sparkles } from "lucide-react";
import { CourseBuilder } from "@/components/course-builder";

export const metadata: Metadata = {
  title: "New course",
  description: "Turn a public YouTube video into a structured PlayToCourse with lessons, notes and quizzes.",
  robots: { index: false, follow: false },
};

export default function NewCoursePage() {
  return (
    <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="eyebrow">
            <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
            Course builder
          </p>
          <h1 className="mt-2.5 text-balance font-display text-[2rem] font-semibold leading-[1.02] tracking-[-0.032em] text-ink sm:text-[2.55rem]">
            Paste a link. Get a{" "}
            <span className="font-serif text-[1.07em] font-normal italic text-brand">course.</span>
          </h1>
          <p className="mt-3 max-w-xl text-[0.98rem] leading-relaxed text-ink-soft">
            Give PlayToCourse any public YouTube video. We’ll read the video, find the natural structure and turn it
            into lessons with study notes, quizzes and a daily plan — no re-uploading, no editing.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <CourseBuilder />

          <aside className="space-y-5">
            <div className="card bg-paper-2 p-6">
              <p className="eyebrow">
                <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
                What makes a great source video
              </p>
              <ul className="mt-4 space-y-3 text-[0.9rem] leading-relaxed text-ink-soft">
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                  <span>
                    <strong className="font-semibold text-ink">It teaches something start-to-finish.</strong> A full
                    tutorial, lecture or workshop works better than a highlight reel.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                  <span>
                    <strong className="font-semibold text-ink">Captions help a lot.</strong> English captions let the
                    AI mode write accurate notes and quiz answers grounded in the transcript.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                  <span>
                    <strong className="font-semibold text-ink">10 minutes to a few hours is ideal.</strong> Very short
                    clips make thin courses; multi-hour videos still work but take longer to process.
                  </span>
                </li>
              </ul>
            </div>

            <div className="card p-6">
              <p className="eyebrow">
                <Info className="h-3.5 w-3.5 text-brand" aria-hidden />
                Guide mode, explained honestly
              </p>
              <p className="mt-3 text-[0.9rem] leading-relaxed text-ink-soft">
                Writing good notes and fair quiz questions needs an AI provider. When the site operator hasn’t
                connected one, your import still works — it just runs in <strong className="font-semibold text-ink">guide
                mode</strong>: lessons follow the creator’s own chapters (or sensible time slices), with no invented
                quizzes. Curated library courses always include full notes and quizzes.
              </p>
            </div>

            <div className="rounded-[24px] bg-[#1b2a14] p-6 text-[#f3f5e7]">
              <p className="eyebrow text-[#b8c85e]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                Private by default
              </p>
              <p className="mt-3 text-[0.92rem] leading-relaxed text-[#f3f5e7]/82">
                Courses you build from links are visible only to you. The original video stays on YouTube and stays
                credited to its creator — PlayToCourse never re-hosts or downloads video.
              </p>
              <Link
                href="/courses"
                className="mt-4 inline-flex items-center gap-1.5 text-[0.88rem] font-semibold text-[#dde8b4] hover:text-white"
              >
                <Compass className="h-4 w-4" aria-hidden />
                Or browse ready-made courses
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <div className="flex items-start gap-3 rounded-[24px] border border-dashed border-line-strong p-5 text-[0.86rem] leading-relaxed text-ink-soft">
              <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
              <p>
                Importing a video that’s already in the library doesn’t duplicate it — we open the existing course and
                save your import allowance. <Link href="/courses" className="font-semibold text-brand link-underline">See what’s already there</Link>.
              </p>
            </div>
          </aside>
        </div>

        <p className="mt-8 flex items-center gap-2 text-[0.82rem] text-ink-mute">
          <Link2 className="h-3.5 w-3.5" aria-hidden />
          Only public YouTube videos can be imported. Private, age-restricted or members-only videos can’t be read.
        </p>
      </div>
    </div>
  );
}
