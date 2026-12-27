import Link from "next/link";
import { ArrowUpRight, ListChecks, Play } from "lucide-react";
import { formatDuration } from "@/lib/utils";

export type CourseCardData = {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  level: string;
  channelTitle: string;
  thumbnailUrl: string;
  durationSeconds: number;
  source: string;
  lessonCount: number;
  quizCount: number;
};

export function CourseCard({ course, priority = false }: { course: CourseCardData; priority?: boolean }) {
  return (
    <article className="group card overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link href={`/courses/${course.slug}`} className="flex h-full flex-col outline-none">
        <div className="relative aspect-[16/9] overflow-hidden bg-paper-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={course.thumbnailUrl}
            alt=""
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-black/10" />
          <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-white/92 px-3 py-1 text-[0.72rem] font-semibold text-[#1B240C] shadow-sm backdrop-blur">
            {course.category}
          </span>
          {course.source === "guide" && (
            <span className="absolute right-3 top-3 inline-flex items-center rounded-full bg-[#1B240C]/80 px-2.5 py-1 text-[0.7rem] font-semibold text-[#DDE8B4] backdrop-blur">
              Guide mode
            </span>
          )}
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/68 px-2.5 py-1 text-[0.72rem] font-semibold text-white backdrop-blur-sm">
            <Play className="h-3 w-3 fill-current" aria-hidden />
            {formatDuration(course.durationSeconds)} video
          </span>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.78rem] font-medium text-ink-mute">
            <span className="truncate">{course.channelTitle}</span>
            <span aria-hidden>·</span>
            <span>{course.level}</span>
          </p>
          <h3 className="mt-2 line-clamp-2 font-display text-[1.16rem] font-semibold leading-[1.22] tracking-[-0.018em] text-ink">
            {course.title}
          </h3>
          <p className="mt-2 line-clamp-2 text-[0.88rem] leading-relaxed text-ink-soft">{course.subtitle}</p>

          <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-[0.8rem] font-medium text-ink-mute">
            <span className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-4">
              <span className="inline-flex items-center gap-1.5">
                <Play className="h-3.5 w-3.5" aria-hidden />
                {course.lessonCount} lessons
              </span>
              {course.quizCount > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <ListChecks className="h-3.5 w-3.5" aria-hidden />
                  {course.quizCount} quiz Qs
                </span>
              )}
            </span>
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper-2 text-ink transition-all duration-300 group-hover:bg-brand group-hover:text-on-brand">
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
