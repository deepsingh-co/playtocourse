import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import { LearnPlayer } from "@/components/learn/learn-player";
import { getAuthUser } from "@/lib/auth/session";
import { getCourseDetail, getLearnCourseData } from "@/lib/queries/courses";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<{ lesson?: string | string[]; t?: string | string[] }>;

function firstValue(value: string | string[] | undefined): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0] ?? "";
  return "";
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getCourseDetail(slug);
  return {
    title: detail ? `${detail.course.title} — Learning room` : "Learning room",
    description: detail?.course.subtitle || "Watch, read, write and check yourself — one lesson at a time.",
    robots: { index: false, follow: false },
  };
}

export default async function LearnPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);

  const user = await getAuthUser();
  if (!user) {
    const nextPath = query.lesson ? `/learn/${slug}?lesson=${firstValue(query.lesson)}` : `/learn/${slug}`;
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  const data = await getLearnCourseData(slug, user.id, { createEnrollment: true });
  if (!data) notFound();

  // If the requested lesson isn't part of this course, fall through to the default.
  const requestedId = firstValue(query.lesson);
  const requested = requestedId ? data.lessons.find((l) => l.id === requestedId) : undefined;

  if (data.lessons.length === 0) {
    return (
      <main id="main" className="flex min-h-dvh flex-col items-center justify-center bg-paper px-6 py-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lime text-on-lime">
          <BookOpen className="h-6 w-6" aria-hidden />
        </span>
        <h1 className="mt-5 font-display text-[1.8rem] font-semibold tracking-[-0.025em] text-ink">
          This course doesn’t have any lessons yet.
        </h1>
        <p className="mt-2 max-w-md text-[0.95rem] leading-relaxed text-ink-soft">
          Head back to your dashboard or the library and pick another course to study today.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/dashboard" className="btn btn-primary">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to Today
          </Link>
          <Link href="/courses" className="btn btn-secondary">
            Browse library
          </Link>
        </div>
      </main>
    );
  }

  const completedSet = new Set(data.completedLessonIds);
  const skippedSet = new Set(data.enrollment.skippedLessonIds);

  const lastLesson = data.enrollment.lastLessonId
    ? data.lessons.find((l) => l.id === data.enrollment.lastLessonId)
    : undefined;
  const firstIncomplete = data.lessons.find((l) => !completedSet.has(l.id) && !skippedSet.has(l.id));
  const initialLesson = requested ?? lastLesson ?? firstIncomplete ?? data.lessons[0];

  // Optional ?t= deep link (from a saved note). Clamp to the chosen lesson's slice.
  let initialAtSeconds: number | null = null;
  const rawT = firstValue(query.t);
  if (rawT) {
    const parsed = Number(rawT);
    if (Number.isFinite(parsed) && parsed >= 0) {
      const start = initialLesson.videoStartSeconds;
      const end = start + initialLesson.durationSeconds;
      initialAtSeconds = Math.min(Math.max(Math.floor(parsed), start), Math.max(start, end - 1));
    }
  }

  return (
    <LearnPlayer
      course={{
        slug: data.course.slug,
        title: data.course.title,
        youtubeId: data.course.youtubeId,
        channelTitle: data.course.channelTitle,
        source: data.course.source,
        isPublic: data.course.isPublic === 1,
        generationNote: data.course.generationNote,
      }}
      modules={data.modules.map((m) => ({ id: m.id, title: m.title }))}
      lessons={data.lessons.map((l) => ({
        id: l.id,
        moduleId: l.moduleId,
        moduleTitle: l.moduleTitle,
        title: l.title,
        summary: l.summary,
        notes: l.notes,
        videoStartSeconds: l.videoStartSeconds,
        durationSeconds: l.durationSeconds,
        position: l.position,
        quiz: l.quiz,
      }))}
      initialLessonId={initialLesson.id}
      initialAtSeconds={initialAtSeconds}
      completedLessonIds={data.completedLessonIds}
      skippedLessonIds={data.enrollment.skippedLessonIds}
      initialNotes={data.notes.map((n) => ({
        id: n.id,
        lessonId: n.lessonId,
        body: n.body,
        timestampSeconds: n.timestampSeconds,
        createdAt: n.createdAt,
      }))}
      hasPlacement={data.placement.length > 0}
      placementCount={data.placement.length}
      initialAchievement={data.achievement}
    />
  );
}
