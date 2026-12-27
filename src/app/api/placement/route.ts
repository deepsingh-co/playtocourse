import { randomUUID } from "node:crypto";
import { and, asc, eq, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { courses, enrollments, lessonProgress, lessons, quizQuestions } from "@/lib/db/schema";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { awardCourseAchievement, type AchievementSummary } from "@/lib/achievements";
import { firstIssue, guardAuthenticatedMutation, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { placementSubmitSchema } from "@/lib/validation";

export const runtime = "nodejs";

/**
 * Grades a placement test. Lessons answered correctly are marked as "known"
 * and skipped in the learner's study plan, so they can start where it matters.
 */
export async function POST(req: Request) {
  const guard = await guardAuthenticatedMutation(req);
  if (guard.response) return guard.response;
  const user = guard.user;

  try {
    const limit = await consumeRateLimit("quiz", user.id, RATE_LIMITS.quiz.limit, RATE_LIMITS.quiz.windowMs);
    if (!limit.allowed) return jsonError("Too many requests. Please wait a moment.", 429, "rate_limited");

    const body = await readJsonBody(req, 16 * 1024);
    if (!body.ok) return body.response;
    const parsed = placementSubmitSchema.safeParse(body.data);
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400, "validation_error");

    const { courseSlug, answers } = parsed.data;

    const courseRows = await db
      .select()
      .from(courses)
      .where(and(eq(courses.slug, courseSlug), or(eq(courses.isPublic, 1), eq(courses.ownerId, user.id))))
      .limit(1);
    const course = courseRows[0];
    if (!course) return jsonError("That course isn't available to your account.", 404, "not_found");

    const questions = await db
      .select()
      .from(quizQuestions)
      .where(and(eq(quizQuestions.courseId, course.id), eq(quizQuestions.kind, "placement")))
      .orderBy(asc(quizQuestions.position));

    if (!questions.length) {
      return jsonError("This course doesn't have a placement test.", 400, "no_placement");
    }

    const answerMap = new Map<string, number>();
    for (const answer of answers) answerMap.set(answer.questionId, answer.selectedIndex);

    let score = 0;
    const knownLessonIds = new Set<string>();
    const results = questions.map((question) => {
      const raw = answerMap.get(question.id);
      const selectedIndex =
        typeof raw === "number" && raw >= 0 && raw < question.options.length ? raw : -1;
      const isCorrect = selectedIndex === question.correctIndex;
      if (isCorrect) {
        score += 1;
        knownLessonIds.add(question.lessonId);
      }
      return {
        questionId: question.id,
        lessonId: question.lessonId,
        selectedIndex,
        correctIndex: question.correctIndex,
        isCorrect,
        explanation: question.explanation,
      };
    });

    const now = new Date().toISOString();
    await db
      .insert(enrollments)
      .values({
        id: randomUUID(),
        userId: user.id,
        courseId: course.id,
        skippedLessonIds: [],
        lastLessonId: null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();

    const enrollmentRows = await db
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.userId, user.id), eq(enrollments.courseId, course.id)))
      .limit(1);
    const enrollment = enrollmentRows[0];

    // Only lessons that belong to this course can ever be added to the skip list.
    const courseLessons = await db
      .select({ id: lessons.id })
      .from(lessons)
      .where(eq(lessons.courseId, course.id))
      .orderBy(asc(lessons.position));
    const validLessonIds = new Set(courseLessons.map((l) => l.id));

    const completedRows = await db
      .select({ lessonId: lessonProgress.lessonId })
      .from(lessonProgress)
      .where(and(eq(lessonProgress.userId, user.id), eq(lessonProgress.courseId, course.id)));
    const completedIds = new Set(completedRows.map((r) => r.lessonId));

    // Completed lessons are already off the plan. Never list one as skipped as well:
    // completion wins everywhere (plan, progress, dashboard), so the two lists stay disjoint.
    const mergedSkipped = new Set<string>(
      (enrollment?.skippedLessonIds ?? []).filter(
        (id) => validLessonIds.has(id) && !completedIds.has(id),
      ),
    );
    for (const id of knownLessonIds) {
      if (!completedIds.has(id)) mergedSkipped.add(id);
    }
    const skippedLessonIds = [...mergedSkipped];

    const nextLesson = courseLessons.find((l) => !mergedSkipped.has(l.id) && !completedIds.has(l.id)) ?? null;

    await db
      .update(enrollments)
      .set({
        skippedLessonIds,
        lastLessonId: nextLesson?.id ?? null,
        updatedAt: now,
      })
      .where(and(eq(enrollments.userId, user.id), eq(enrollments.courseId, course.id)));

    // Placement can finish a course only when the learner already completed at least one
    // lesson and this check covers the rest. Placing out of everything awards nothing.
    let achievement: AchievementSummary | null = null;
    if (completedIds.size > 0) {
      const award = await awardCourseAchievement(user.id, course.id);
      if (award?.newlyAwarded) achievement = award.achievement;
    }

    return jsonOk({
      score,
      total: questions.length,
      results,
      skippedLessonIds,
      nextLessonId: nextLesson?.id ?? null,
      achievement,
    });
  } catch (error) {
    console.error("Placement submit failed", error);
    return jsonError("We couldn't check your placement answers. Please try again.", 500, "server_error");
  }
}
