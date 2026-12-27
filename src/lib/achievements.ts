import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { achievements, courses, enrollments, lessonProgress, lessons } from "@/lib/db/schema";
import {
  ACHIEVEMENT_STARS,
  hasEarnedAchievement,
  hashString,
  pickAchievementNote,
  type AchievementSummary,
} from "@/lib/achievement-rules";

export { ACHIEVEMENT_STARS, hasEarnedAchievement, pickAchievementNote, type AchievementSummary };

/** Achievement plus the course card fields used on the trophy shelf and dashboard. */
export type UserAchievement = AchievementSummary & {
  courseCategory: string;
  courseThumbnailUrl: string;
};

export type AwardResult = { achievement: AchievementSummary; newlyAwarded: boolean };

export async function getCourseAchievement(userId: string, courseId: string): Promise<AchievementSummary | null> {
  const rows = await db
    .select({
      id: achievements.id,
      courseId: achievements.courseId,
      courseSlug: courses.slug,
      courseTitle: courses.title,
      stars: achievements.stars,
      note: achievements.note,
      completedAt: achievements.completedAt,
    })
    .from(achievements)
    .innerJoin(courses, eq(courses.id, achievements.courseId))
    .where(and(eq(achievements.userId, userId), eq(achievements.courseId, courseId)))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Checks whether the learner has finished the course right now and, if so, stores the
 * achievement once. Safe to call after every progress/placement write: it is idempotent
 * (unique user+course index), and `newlyAwarded` is true only for the call that created
 * the row, so the celebration fires exactly once.
 */
export async function awardCourseAchievement(userId: string, courseId: string): Promise<AwardResult | null> {
  try {
    const courseRows = await db
      .select({ id: courses.id, title: courses.title })
      .from(courses)
      .where(eq(courses.id, courseId))
      .limit(1);
    const course = courseRows[0];
    if (!course) return null;

    const [courseLessons, progressRows, enrollmentRows, existing] = await Promise.all([
      db.select({ id: lessons.id }).from(lessons).where(eq(lessons.courseId, courseId)),
      db
        .select({ lessonId: lessonProgress.lessonId })
        .from(lessonProgress)
        .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.courseId, courseId))),
      db
        .select({ skippedLessonIds: enrollments.skippedLessonIds })
        .from(enrollments)
        .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, courseId)))
        .limit(1),
      getCourseAchievement(userId, courseId),
    ]);

    const earned = hasEarnedAchievement(
      courseLessons,
      progressRows.map((row) => row.lessonId),
      enrollmentRows[0]?.skippedLessonIds ?? [],
    );
    if (!earned) return null;
    if (existing) return { achievement: existing, newlyAwarded: false };

    const id = randomUUID();
    const note = pickAchievementNote(course.title, hashString(`${userId}:${courseId}`));
    await db
      .insert(achievements)
      .values({
        id,
        userId,
        courseId,
        stars: ACHIEVEMENT_STARS,
        note,
        completedAt: new Date().toISOString(),
      })
      .onConflictDoNothing();

    // Re-read so a concurrent request that won the insert returns the stored row, and only
    // the request whose id was actually stored reports newlyAwarded.
    const stored = await getCourseAchievement(userId, courseId);
    if (!stored) return null;
    return { achievement: stored, newlyAwarded: stored.id === id };
  } catch (error) {
    console.error("Failed to award course achievement", error);
    return null;
  }
}

/**
 * Gives trophies to courses that were already finished before achievements existed
 * (or if an award write ever failed). Only courses with at least one completed lesson
 * are considered.
 */
async function backfillAchievements(userId: string): Promise<void> {
  const [progressCourses, earnedRows] = await Promise.all([
    db
      .selectDistinct({ courseId: lessonProgress.courseId })
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, userId)),
    db.select({ courseId: achievements.courseId }).from(achievements).where(eq(achievements.userId, userId)),
  ]);
  const owned = new Set(earnedRows.map((row) => row.courseId));
  for (const row of progressCourses) {
    if (!owned.has(row.courseId)) await awardCourseAchievement(userId, row.courseId);
  }
}

/** The learner's trophy shelf, newest first. */
export async function getUserAchievements(userId: string): Promise<UserAchievement[]> {
  try {
    await backfillAchievements(userId);
    return await db
      .select({
        id: achievements.id,
        courseId: achievements.courseId,
        courseSlug: courses.slug,
        courseTitle: courses.title,
        courseCategory: courses.category,
        courseThumbnailUrl: courses.thumbnailUrl,
        stars: achievements.stars,
        note: achievements.note,
        completedAt: achievements.completedAt,
      })
      .from(achievements)
      .innerJoin(courses, eq(courses.id, achievements.courseId))
      .where(eq(achievements.userId, userId))
      .orderBy(desc(achievements.completedAt));
  } catch (error) {
    console.error("Failed to load achievements", error);
    return [];
  }
}
