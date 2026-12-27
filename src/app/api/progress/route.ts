import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { enrollments, lessonProgress } from "@/lib/db/schema";
import { getAccessibleLesson } from "@/lib/access";
import { awardCourseAchievement, type AchievementSummary } from "@/lib/achievements";
import { firstIssue, guardAuthenticatedMutation, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { progressSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const guard = await guardAuthenticatedMutation(req);
  if (guard.response) return guard.response;
  const user = guard.user;

  try {
    const body = await readJsonBody(req, 2 * 1024);
    if (!body.ok) return body.response;
    const parsed = progressSchema.safeParse(body.data);
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400, "validation_error");

    const { lessonId, completed } = parsed.data;
    const access = await getAccessibleLesson(lessonId, user.id);
    if (!access) return jsonError("That lesson isn't available to your account.", 404, "not_found");

    const now = new Date().toISOString();
    const courseId = access.course.id;

    // Ensure an enrollment exists for this learner and course.
    await db
      .insert(enrollments)
      .values({
        id: randomUUID(),
        userId: user.id,
        courseId,
        skippedLessonIds: [],
        lastLessonId: lessonId,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();

    if (completed) {
      await db
        .insert(lessonProgress)
        .values({
          id: randomUUID(),
          userId: user.id,
          courseId,
          lessonId,
          completedAt: now,
        })
        .onConflictDoNothing();
    } else {
      await db
        .delete(lessonProgress)
        .where(and(eq(lessonProgress.userId, user.id), eq(lessonProgress.lessonId, lessonId)));
    }

    await db
      .update(enrollments)
      .set({ lastLessonId: lessonId, updatedAt: now })
      .where(and(eq(enrollments.userId, user.id), eq(enrollments.courseId, courseId)));

    // Finishing the last active lesson unlocks the course trophy exactly once. Undoing a
    // lesson never takes an earned achievement away.
    let achievement: AchievementSummary | null = null;
    if (completed) {
      const award = await awardCourseAchievement(user.id, courseId);
      if (award?.newlyAwarded) achievement = award.achievement;
    }

    return jsonOk({ lessonId, completed, achievement });
  } catch (error) {
    console.error("Progress update failed", error);
    return jsonError("We couldn't save your progress. Please try again.", 500, "server_error");
  }
}
