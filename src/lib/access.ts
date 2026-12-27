import { and, eq, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { courses, lessons, type CourseRow, type LessonRow } from "@/lib/db/schema";

/**
 * Returns a lesson only if the signed-in user may access it: the lesson must
 * exist and its course must be public or owned by the user.
 */
export async function getAccessibleLesson(
  lessonId: string,
  userId: string,
): Promise<{ lesson: LessonRow; course: CourseRow } | null> {
  try {
    const rows = await db
      .select({ lesson: lessons, course: courses })
      .from(lessons)
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(and(eq(lessons.id, lessonId), or(eq(courses.isPublic, 1), eq(courses.ownerId, userId))))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Access check failed", error);
    return null;
  }
}

/** True when the course exists and is public or owned by the user. */
export async function canAccessCourse(course: CourseRow, userId: string): Promise<boolean> {
  return course.isPublic === 1 || course.ownerId === userId;
}
