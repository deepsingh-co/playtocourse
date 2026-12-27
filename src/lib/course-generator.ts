import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { courses, lessons, modules, quizQuestions } from "@/lib/db/schema";
import { authorCourseWithAI, buildGuideCourse, type GeneratedCourse } from "@/lib/ai";
import { fetchYouTubeData, parseYouTubeUrl, YouTubeError } from "@/lib/youtube";
import { slugify } from "@/lib/utils";

export type CreateCourseResult = {
  courseId: string;
  slug: string;
  title: string;
  existing: boolean;
  mode: "ai" | "guide";
};

function shortSuffix(): string {
  return randomBytes(4).toString("hex").slice(0, 5);
}

async function uniqueSlug(title: string): Promise<string> {
  const base = slugify(title).slice(0, 58) || "course";
  for (let i = 0; i < 6; i++) {
    const candidate = `${base}-${shortSuffix()}`;
    const existing = await db
      .select({ id: courses.id })
      .from(courses)
      .where(eq(courses.slug, candidate))
      .limit(1);
    if (!existing.length) return candidate;
  }
  return `${base}-${randomUUID().slice(0, 8)}`;
}

/** Finds a course the user can already open for this video (public or their own). */
export async function findReusableCourse(videoId: string, userId: string) {
  const rows = await db
    .select({ id: courses.id, slug: courses.slug, title: courses.title, source: courses.source })
    .from(courses)
    .where(
      and(
        eq(courses.youtubeId, videoId),
        or(eq(courses.isPublic, 1), eq(courses.ownerId, userId)),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Imports a YouTube video as a private course for the user.
 * Existing public/owned courses for the same video are reused instead of duplicated.
 */
export async function createCourseFromYouTube(
  userId: string,
  youtubeUrl: string,
): Promise<CreateCourseResult> {
  const parsed = parseYouTubeUrl(youtubeUrl);
  if (!parsed) {
    throw new YouTubeError("That doesn't look like a YouTube video link.", "invalid_url", 400);
  }

  const reusable = await findReusableCourse(parsed.videoId, userId);
  if (reusable) {
    return {
      courseId: reusable.id,
      slug: reusable.slug,
      title: reusable.title,
      existing: true,
      mode: reusable.source === "guide" ? "guide" : "ai",
    };
  }

  const video = await fetchYouTubeData(parsed.videoId);
  const aiCourse = await authorCourseWithAI(video);
  const generated: GeneratedCourse = aiCourse ?? buildGuideCourse(video);
  const mode = generated.mode;

  const now = new Date().toISOString();
  const courseId = randomUUID();
  const slug = await uniqueSlug(video.title);
  const title = video.title.slice(0, 180);

  const generationNote =
    mode === "ai"
      ? "Lessons, study notes and quizzes were written from the video transcript, then checked against the source timestamps."
      : "Guide mode: lessons follow the video's public chapters or even time slices. AI-written notes and quizzes are not enabled on this server.";

  await db.insert(courses).values({
    id: courseId,
    slug,
    ownerId: userId,
    title,
    subtitle: generated.subtitle,
    description: generated.description,
    category: generated.category,
    level: generated.level,
    youtubeId: video.videoId,
    channelTitle: video.channelTitle,
    thumbnailUrl: video.thumbnailUrl,
    durationSeconds: video.durationSeconds,
    isPublic: 0,
    status: "ready",
    source: mode,
    generationNote,
    featured: 0,
    createdAt: now,
    updatedAt: now,
  });

  try {
    // Group consecutive lessons that share a module name.
    const moduleGroups: { title: string; lessons: GeneratedCourse["lessons"] }[] = [];
    for (const lesson of generated.lessons) {
      const last = moduleGroups[moduleGroups.length - 1];
      if (last && last.title === lesson.module) last.lessons.push(lesson);
      else moduleGroups.push({ title: lesson.module, lessons: [lesson] });
    }

    const lessonIdByIndex: string[] = [];
    let lessonPosition = 0;

    for (let m = 0; m < moduleGroups.length; m++) {
      const group = moduleGroups[m];
      const moduleId = randomUUID();
      await db.insert(modules).values({
        id: moduleId,
        courseId,
        title: group.title.slice(0, 80) || `Module ${m + 1}`,
        position: m,
      });

      for (const lesson of group.lessons) {
        const lessonId = randomUUID();
        lessonIdByIndex.push(lessonId);
        await db.insert(lessons).values({
          id: lessonId,
          courseId,
          moduleId,
          title: lesson.title.slice(0, 120),
          summary: lesson.summary.slice(0, 420),
          notes: {
            summary: lesson.summary,
            keyPoints: lesson.keyPoints,
            keyTerms: lesson.keyTerms.length ? lesson.keyTerms : undefined,
          },
          videoStartSeconds: lesson.startSeconds,
          durationSeconds: Math.max(30, lesson.endSeconds - lesson.startSeconds),
          position: lessonPosition++,
          createdAt: now,
        });

        const quizRows = lesson.quiz.map((q, index) => ({
          id: randomUUID(),
          courseId,
          lessonId,
          kind: "lesson" as const,
          prompt: q.prompt,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          timestampSeconds: q.timestampSeconds,
          position: index,
        }));
        if (quizRows.length) await db.insert(quizQuestions).values(quizRows);
      }
    }

    const placementRows = generated.placement
      .map((p, index) => {
        const lessonId = lessonIdByIndex[p.lessonIndex];
        if (!lessonId) return null;
        return {
          id: randomUUID(),
          courseId,
          lessonId,
          kind: "placement" as const,
          prompt: p.prompt,
          options: p.options,
          correctIndex: p.correctIndex,
          explanation: p.explanation,
          timestampSeconds: 0,
          position: index,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);
    if (placementRows.length) await db.insert(quizQuestions).values(placementRows);
  } catch (error) {
    // Do not leave half-built courses behind.
    await db.delete(courses).where(eq(courses.id, courseId)).catch(() => undefined);
    throw error;
  }

  return { courseId, slug, title, existing: false, mode };
}
