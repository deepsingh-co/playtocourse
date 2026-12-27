import { and, asc, count, desc, eq, inArray, like, or, sql, sum } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  courses,
  enrollments,
  lessonProgress,
  lessons,
  modules,
  notes,
  quizAttempts,
  quizQuestions,
  type CourseRow,
  type LessonNotes,
  type LessonRow,
  type ModuleRow,
} from "@/lib/db/schema";
import {
  awardCourseAchievement,
  getUserAchievements,
  type AchievementSummary,
  type UserAchievement,
} from "@/lib/achievements";
import { buildStudyPlan, courseProgressPercent } from "@/lib/planner";

export type LibraryStats = {
  courses: number;
  lessons: number;
  quizQuestions: number;
  creators: number;
  categories: number;
  totalSeconds: number;
};

export async function getLibraryStats(): Promise<LibraryStats> {
  try {
    const [courseAgg] = await db
      .select({
        courseCount: count(),
        totalSeconds: sum(courses.durationSeconds),
        creators: sql<number>`count(distinct ${courses.channelTitle})`,
        categories: sql<number>`count(distinct ${courses.category})`,
      })
      .from(courses)
      .where(eq(courses.isPublic, 1));

    const [lessonAgg] = await db
      .select({ lessonCount: count() })
      .from(lessons)
      .innerJoin(courses, eq(courses.id, lessons.courseId))
      .where(eq(courses.isPublic, 1));

    const [quizAgg] = await db
      .select({ quizCount: count() })
      .from(quizQuestions)
      .innerJoin(courses, eq(courses.id, quizQuestions.courseId))
      .where(and(eq(courses.isPublic, 1), eq(quizQuestions.kind, "lesson")));

    return {
      courses: Number(courseAgg?.courseCount ?? 0),
      totalSeconds: Number(courseAgg?.totalSeconds ?? 0),
      creators: Number(courseAgg?.creators ?? 0),
      categories: Number(courseAgg?.categories ?? 0),
      lessons: Number(lessonAgg?.lessonCount ?? 0),
      quizQuestions: Number(quizAgg?.quizCount ?? 0),
    };
  } catch (error) {
    console.error("Failed to load library stats", error);
    return { courses: 0, lessons: 0, quizQuestions: 0, creators: 0, categories: 0, totalSeconds: 0 };
  }
}

// Correlated subqueries use explicit, table-qualified identifiers on purpose: Drizzle strips
// table qualifiers inside sql`` templates for single-table queries, which would turn
// `"lessons"."course_id" = "courses"."id"` into `"course_id" = "id"` (both resolving to the
// inner table) and every course card would show "0 lessons".
const lessonCountSql = sql<number>`(select count(*) from "lessons" where "lessons"."course_id" = "courses"."id")`;
const quizCountSql = sql<number>`(select count(*) from "quiz_questions" where "quiz_questions"."course_id" = "courses"."id" and "quiz_questions"."kind" = 'lesson')`;

export type LibraryCourseCard = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  level: string;
  channelTitle: string;
  thumbnailUrl: string;
  durationSeconds: number;
  source: string;
  featured: number;
  createdAt: string;
  lessonCount: number;
  quizCount: number;
};

export async function getFeaturedCourses(limit = 6): Promise<LibraryCourseCard[]> {
  try {
    const rows = await db
      .select({
        id: courses.id,
        slug: courses.slug,
        title: courses.title,
        subtitle: courses.subtitle,
        category: courses.category,
        level: courses.level,
        channelTitle: courses.channelTitle,
        thumbnailUrl: courses.thumbnailUrl,
        durationSeconds: courses.durationSeconds,
        source: courses.source,
        featured: courses.featured,
        createdAt: courses.createdAt,
        lessonCount: lessonCountSql,
        quizCount: quizCountSql,
      })
      .from(courses)
      .where(eq(courses.isPublic, 1))
      .orderBy(desc(courses.featured), asc(courses.createdAt))
      .limit(limit);
    return rows.map((r) => ({
      ...r,
      lessonCount: Number(r.lessonCount),
      quizCount: Number(r.quizCount),
    }));
  } catch (error) {
    console.error("Failed to load featured courses", error);
    return [];
  }
}

export async function getPublicCourses(options: { q?: string; category?: string } = {}): Promise<{
  courses: LibraryCourseCard[];
  categories: { category: string; count: number }[];
}> {
  try {
    const filters = [eq(courses.isPublic, 1)];
    const q = options.q?.trim().slice(0, 80);
    if (q) {
      const pattern = `%${q.replace(/[%_]/g, "")}%`;
      filters.push(or(like(courses.title, pattern), like(courses.channelTitle, pattern), like(courses.category, pattern))!);
    }
    if (options.category) {
      filters.push(eq(courses.category, options.category.slice(0, 40)));
    }

    const rows = await db
      .select({
        id: courses.id,
        slug: courses.slug,
        title: courses.title,
        subtitle: courses.subtitle,
        category: courses.category,
        level: courses.level,
        channelTitle: courses.channelTitle,
        thumbnailUrl: courses.thumbnailUrl,
        durationSeconds: courses.durationSeconds,
        source: courses.source,
        featured: courses.featured,
        createdAt: courses.createdAt,
        lessonCount: lessonCountSql,
        quizCount: quizCountSql,
      })
      .from(courses)
      .where(and(...filters))
      .orderBy(desc(courses.featured), asc(courses.createdAt))
      .limit(60);

    const categoryRows = await db
      .select({ category: courses.category, count: count() })
      .from(courses)
      .where(eq(courses.isPublic, 1))
      .groupBy(courses.category)
      .orderBy(desc(count()));

    return {
      courses: rows.map((r) => ({
        ...r,
        lessonCount: Number(r.lessonCount),
        quizCount: Number(r.quizCount),
      })),
      categories: categoryRows.map((c) => ({ category: c.category, count: Number(c.count) })),
    };
  } catch (error) {
    console.error("Failed to load courses", error);
    return { courses: [], categories: [] };
  }
}

export type LessonWithMeta = LessonRow & { moduleTitle: string; quizCount: number };
export type ModuleWithLessons = ModuleRow & { lessons: LessonWithMeta[] };

export type CourseDetail = {
  course: CourseRow;
  modules: ModuleWithLessons[];
  lessonCount: number;
  quizCount: number;
  placementCount: number;
  totalLessonSeconds: number;
};

export async function getCourseDetail(slug: string, viewerId?: string | null): Promise<CourseDetail | null> {
  try {
    const courseRows = await db.select().from(courses).where(eq(courses.slug, slug)).limit(1);
    const course = courseRows[0];
    if (!course) return null;
    if (!course.isPublic && course.ownerId !== viewerId) return null;

    const moduleRows = await db
      .select()
      .from(modules)
      .where(eq(modules.courseId, course.id))
      .orderBy(asc(modules.position));
    const lessonRows = await db
      .select()
      .from(lessons)
      .where(eq(lessons.courseId, course.id))
      .orderBy(asc(lessons.position));

    const quizCounts = await db
      .select({ lessonId: quizQuestions.lessonId, kind: quizQuestions.kind, count: count() })
      .from(quizQuestions)
      .where(eq(quizQuestions.courseId, course.id))
      .groupBy(quizQuestions.lessonId, quizQuestions.kind);

    const lessonQuizMap = new Map<string, number>();
    let placementCount = 0;
    for (const qc of quizCounts) {
      if (qc.kind === "lesson") lessonQuizMap.set(qc.lessonId, Number(qc.count));
      else placementCount += Number(qc.count);
    }

    const moduleMap = new Map<string, ModuleWithLessons>();
    for (const mod of moduleRows) moduleMap.set(mod.id, { ...mod, lessons: [] });
    for (const lesson of lessonRows) {
      const parent = moduleMap.get(lesson.moduleId);
      if (parent) {
        parent.lessons.push({ ...lesson, moduleTitle: parent.title, quizCount: lessonQuizMap.get(lesson.id) ?? 0 });
      }
    }

    const builtModules = [...moduleMap.values()].filter((m) => m.lessons.length > 0);
    const quizCount = [...lessonQuizMap.values()].reduce((a, b) => a + b, 0);
    return {
      course,
      modules: builtModules,
      lessonCount: lessonRows.length,
      quizCount,
      placementCount,
      totalLessonSeconds: lessonRows.reduce((sum, l) => sum + l.durationSeconds, 0),
    };
  } catch (error) {
    console.error("Failed to load course detail", error);
    return null;
  }
}

/* ──────────────────────────  Learn / enrollment  ────────────────────────── */

export type SafeQuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
};

export type LearnLesson = {
  id: string;
  moduleId: string;
  moduleTitle: string;
  title: string;
  summary: string;
  notes: LessonNotes;
  videoStartSeconds: number;
  durationSeconds: number;
  position: number;
  quiz: SafeQuizQuestion[];
};

export type LearnModule = { id: string; title: string; position: number };

export type LearnCourseData = {
  course: CourseRow;
  modules: LearnModule[];
  lessons: LearnLesson[];
  placement: SafeQuizQuestion[];
  enrollment: { id: string; skippedLessonIds: string[]; lastLessonId: string | null };
  completedLessonIds: string[];
  achievement: AchievementSummary | null;
  notes: { id: string; lessonId: string; body: string; timestampSeconds: number; createdAt: string }[];
};

/** Ensures an enrollment row exists and returns the learn-page payload. */
export async function getLearnCourseData(
  slug: string,
  userId: string,
  options: { createEnrollment?: boolean } = {},
): Promise<LearnCourseData | null> {
  const courseRows = await db.select().from(courses).where(eq(courses.slug, slug)).limit(1);
  const course = courseRows[0];
  if (!course) return null;
  if (!course.isPublic && course.ownerId !== userId) return null;

  // Enrollment (idempotent).
  let enrollmentRows = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, course.id)))
    .limit(1);
  if (!enrollmentRows.length && options.createEnrollment !== false) {
    const now = new Date().toISOString();
    await db
      .insert(enrollments)
      .values({
        id: crypto.randomUUID(),
        userId,
        courseId: course.id,
        skippedLessonIds: [],
        lastLessonId: null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
    enrollmentRows = await db
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, course.id)))
      .limit(1);
  }
  const enrollment = enrollmentRows[0];
  if (!enrollment) return null;

  const moduleRows = await db
    .select()
    .from(modules)
    .where(eq(modules.courseId, course.id))
    .orderBy(asc(modules.position));
  const lessonRows = await db
    .select()
    .from(lessons)
    .where(eq(lessons.courseId, course.id))
    .orderBy(asc(lessons.position));
  const quizRows = await db
    .select({
      id: quizQuestions.id,
      lessonId: quizQuestions.lessonId,
      kind: quizQuestions.kind,
      prompt: quizQuestions.prompt,
      options: quizQuestions.options,
      position: quizQuestions.position,
    })
    .from(quizQuestions)
    .where(eq(quizQuestions.courseId, course.id))
    .orderBy(asc(quizQuestions.position));

  const progressRows = await db
    .select({ lessonId: lessonProgress.lessonId })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), eq(lessonProgress.courseId, course.id)));

  const noteRows = await db
    .select({
      id: notes.id,
      lessonId: notes.lessonId,
      body: notes.body,
      timestampSeconds: notes.timestampSeconds,
      createdAt: notes.createdAt,
    })
    .from(notes)
    .where(and(eq(notes.userId, userId), eq(notes.courseId, course.id)))
    .orderBy(desc(notes.createdAt));

  // Existing trophy, or a silent backfill for a course that was finished before
  // achievements shipped. The live celebration is triggered by /api/progress instead.
  const award = await awardCourseAchievement(userId, course.id);
  const achievement = award?.achievement ?? null;

  const moduleTitle = new Map(moduleRows.map((m) => [m.id, m.title]));
  const lessonQuiz = new Map<string, SafeQuizQuestion[]>();
  const placement: SafeQuizQuestion[] = [];
  for (const q of quizRows) {
    const safe = { id: q.id, prompt: q.prompt, options: q.options };
    if (q.kind === "placement") placement.push(safe);
    else {
      const list = lessonQuiz.get(q.lessonId) ?? [];
      list.push(safe);
      lessonQuiz.set(q.lessonId, list);
    }
  }

  const builtModules: LearnModule[] = moduleRows.map((m) => ({ id: m.id, title: m.title, position: m.position }));
  const builtLessons: LearnLesson[] = lessonRows.map((l) => ({
    id: l.id,
    moduleId: l.moduleId,
    moduleTitle: moduleTitle.get(l.moduleId) ?? "",
    title: l.title,
    summary: l.summary,
    notes: l.notes,
    videoStartSeconds: l.videoStartSeconds,
    durationSeconds: l.durationSeconds,
    position: l.position,
    quiz: lessonQuiz.get(l.id) ?? [],
  }));

  return {
    course,
    modules: builtModules,
    lessons: builtLessons,
    placement,
    enrollment: {
      id: enrollment.id,
      skippedLessonIds: enrollment.skippedLessonIds ?? [],
      lastLessonId: enrollment.lastLessonId,
    },
    completedLessonIds: progressRows.map((p) => p.lessonId),
    achievement,
    notes: noteRows,
  };
}

/* ──────────────────────────  Dashboard / overview  ────────────────────────── */

export type CourseOverview = {
  course: CourseRow;
  totalLessons: number;
  completedCount: number;
  skippedCount: number;
  remainingCount: number;
  totalSeconds: number;
  remainingSeconds: number;
  percent: number;
  nextLesson: { id: string; title: string; durationSeconds: number; position: number } | null;
  enrolled: boolean;
  isOwner: boolean;
  lastActivity: string | null;
};

export async function getUserCoursesOverview(userId: string): Promise<CourseOverview[]> {
  try {
    const enrollmentRows = await db
      .select({ enrollment: enrollments, course: courses })
      .from(enrollments)
      .innerJoin(courses, eq(courses.id, enrollments.courseId))
      .where(eq(enrollments.userId, userId))
      .orderBy(desc(enrollments.updatedAt));

    const ownedRows = await db
      .select()
      .from(courses)
      .where(eq(courses.ownerId, userId))
      .orderBy(desc(courses.createdAt));

    const courseMap = new Map<string, { course: CourseRow; enrollment?: typeof enrollments.$inferSelect }>();
    for (const row of enrollmentRows) courseMap.set(row.course.id, { course: row.course, enrollment: row.enrollment });
    for (const owned of ownedRows) {
      if (!courseMap.has(owned.id)) courseMap.set(owned.id, { course: owned });
    }
    const ids = [...courseMap.keys()];
    if (!ids.length) return [];

    const lessonRows = await db
      .select({
        id: lessons.id,
        courseId: lessons.courseId,
        title: lessons.title,
        durationSeconds: lessons.durationSeconds,
        position: lessons.position,
      })
      .from(lessons)
      .where(inArray(lessons.courseId, ids))
      .orderBy(asc(lessons.position));

    const progressRows = await db
      .select({ courseId: lessonProgress.courseId, lessonId: lessonProgress.lessonId, completedAt: lessonProgress.completedAt })
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, userId));

    const lessonsByCourse = new Map<string, typeof lessonRows>();
    for (const l of lessonRows) {
      const list = lessonsByCourse.get(l.courseId) ?? [];
      list.push(l);
      lessonsByCourse.set(l.courseId, list);
    }
    const completedByCourse = new Map<string, { ids: Set<string>; last: string | null }>();
    for (const p of progressRows) {
      const entry = completedByCourse.get(p.courseId) ?? { ids: new Set<string>(), last: null };
      entry.ids.add(p.lessonId);
      if (!entry.last || p.completedAt > entry.last) entry.last = p.completedAt;
      completedByCourse.set(p.courseId, entry);
    }

    const overviews: CourseOverview[] = [];
    for (const { course, enrollment } of courseMap.values()) {
      const courseLessons = lessonsByCourse.get(course.id) ?? [];
      const completed = completedByCourse.get(course.id);
      const completedIds = completed?.ids ?? new Set<string>();
      const skippedIds = enrollment?.skippedLessonIds ?? [];
      const plan = buildStudyPlan(courseLessons, 60, { completedIds, skippedIds });
      overviews.push({
        course,
        totalLessons: plan.totalCount,
        completedCount: plan.completedCount,
        skippedCount: plan.skippedCount,
        remainingCount: plan.remainingCount,
        totalSeconds: courseLessons.reduce((sum, l) => sum + l.durationSeconds, 0),
        remainingSeconds: plan.remainingSeconds,
        percent: courseProgressPercent(courseLessons, completedIds, skippedIds),
        nextLesson: plan.nextLesson
          ? {
              id: plan.nextLesson.id,
              title: plan.nextLesson.title,
              durationSeconds: plan.nextLesson.durationSeconds,
              position: plan.nextLesson.position,
            }
          : null,
        enrolled: Boolean(enrollment),
        isOwner: course.ownerId === userId,
        lastActivity: completed?.last ?? enrollment?.updatedAt ?? null,
      });
    }

    overviews.sort((a, b) => {
      if (a.enrolled !== b.enrolled) return a.enrolled ? -1 : 1;
      return (b.lastActivity ?? b.course.createdAt).localeCompare(a.lastActivity ?? a.course.createdAt);
    });
    return overviews;
  } catch (error) {
    console.error("Failed to load course overview", error);
    return [];
  }
}

export type TodayPlanItem = {
  course: CourseRow;
  lesson: { id: string; title: string; durationSeconds: number; position: number };
  coursePercent: number;
};

export type DashboardData = {
  overviews: CourseOverview[];
  inProgress: CourseOverview[];
  todayPlan: TodayPlanItem[];
  plannedSeconds: number;
  dailyMinutes: number;
  completedToday: number;
  activityLast7Days: { date: string; count: number }[];
  quizStats: { attempts: number; correct: number; total: number };
  noteCount: number;
  achievements: UserAchievement[];
  totalStars: number;
};

export async function getDashboardData(userId: string, dailyMinutes: number): Promise<DashboardData> {
  const overviews = await getUserCoursesOverview(userId);
  const inProgress = overviews.filter((o) => o.enrolled && o.remainingCount > 0);
  const completed = overviews.filter((o) => o.enrolled && o.remainingCount === 0);

  // Fill today's plan from the learner's in-progress courses, in order.
  const planBudget = dailyMinutes * 60;
  let planned = 0;
  const todayPlan: TodayPlanItem[] = [];

  const ids = inProgress.map((o) => o.course.id);
  const lessonsByCourse = new Map<string, { id: string; title: string; durationSeconds: number; position: number }[]>();
  const progressByCourse = new Map<string, Set<string>>();
  if (ids.length) {
    const lessonRows = await db
      .select({
        id: lessons.id,
        courseId: lessons.courseId,
        title: lessons.title,
        durationSeconds: lessons.durationSeconds,
        position: lessons.position,
      })
      .from(lessons)
      .where(inArray(lessons.courseId, ids))
      .orderBy(asc(lessons.position));
    for (const l of lessonRows) {
      const list = lessonsByCourse.get(l.courseId) ?? [];
      list.push({ id: l.id, title: l.title, durationSeconds: l.durationSeconds, position: l.position });
      lessonsByCourse.set(l.courseId, list);
    }
    const progressRows = await db
      .select({ courseId: lessonProgress.courseId, lessonId: lessonProgress.lessonId })
      .from(lessonProgress)
      .where(eq(lessonProgress.userId, userId));
    for (const p of progressRows) {
      const set = progressByCourse.get(p.courseId) ?? new Set<string>();
      set.add(p.lessonId);
      progressByCourse.set(p.courseId, set);
    }
  }

  for (const item of inProgress) {
    if (planned >= planBudget) break;
    const courseLessons = lessonsByCourse.get(item.course.id) ?? [];
    const completedSet = progressByCourse.get(item.course.id) ?? new Set<string>();
    const enrollment = await db
      .select({ skipped: enrollments.skippedLessonIds })
      .from(enrollments)
      .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, item.course.id)))
      .limit(1);
    const plan = buildStudyPlan(courseLessons, dailyMinutes, {
      completedIds: completedSet,
      skippedIds: enrollment[0]?.skipped ?? [],
    });
    for (const lesson of plan.remainingLessons) {
      const weight = Math.max(lesson.durationSeconds, 60);
      if (todayPlan.length > 0 && planned + weight > planBudget) break;
      todayPlan.push({ course: item.course, lesson, coursePercent: item.percent });
      planned += weight;
      if (planned >= planBudget) break;
    }
  }

  // Activity for the last 7 days (completed lessons count as a learning session).
  const since = new Date();
  since.setDate(since.getDate() - 7);
  const sinceIso = since.toISOString();
  const recentProgress = await db
    .select({ completedAt: lessonProgress.completedAt })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.userId, userId), sql`${lessonProgress.completedAt} >= ${sinceIso}`));

  const counts = new Map<string, number>();
  for (const row of recentProgress) {
    const d = new Date(row.completedAt);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const activityLast7Days: { date: string; count: number }[] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    activityLast7Days.push({ date: key, count: counts.get(key) ?? 0 });
  }
  const todayKey = activityLast7Days[activityLast7Days.length - 1]?.date;
  const completedToday = activityLast7Days.find((d) => d.date === todayKey)?.count ?? 0;

  const attemptRows = await db
    .select({ score: quizAttempts.score, total: quizAttempts.total })
    .from(quizAttempts)
    .where(eq(quizAttempts.userId, userId));
  const quizStats = attemptRows.reduce(
    (acc, row) => ({ attempts: acc.attempts + 1, correct: acc.correct + row.score, total: acc.total + row.total }),
    { attempts: 0, correct: 0, total: 0 },
  );

  const noteCountRows = await db.select({ count: count() }).from(notes).where(eq(notes.userId, userId));
  const achievements = await getUserAchievements(userId);

  return {
    overviews,
    inProgress: [...inProgress, ...completed],
    todayPlan,
    plannedSeconds: planned,
    dailyMinutes,
    completedToday,
    activityLast7Days,
    quizStats,
    noteCount: Number(noteCountRows[0]?.count ?? 0),
    achievements,
    totalStars: achievements.reduce((sum, item) => sum + item.stars, 0),
  };
}

export type NoteWithContext = {
  id: string;
  body: string;
  timestampSeconds: number;
  createdAt: string;
  courseSlug: string;
  courseTitle: string;
  lessonId: string;
  lessonTitle: string;
  lessonVideoStart: number;
};

export async function getNotesForUser(userId: string): Promise<NoteWithContext[]> {
  try {
    return await db
      .select({
        id: notes.id,
        body: notes.body,
        timestampSeconds: notes.timestampSeconds,
        createdAt: notes.createdAt,
        courseSlug: courses.slug,
        courseTitle: courses.title,
        lessonId: lessons.id,
        lessonTitle: lessons.title,
        lessonVideoStart: lessons.videoStartSeconds,
      })
      .from(notes)
      .innerJoin(courses, eq(courses.id, notes.courseId))
      .innerJoin(lessons, eq(lessons.id, notes.lessonId))
      .where(eq(notes.userId, userId))
      .orderBy(desc(notes.createdAt))
      .limit(200);
  } catch (error) {
    console.error("Failed to load notes", error);
    return [];
  }
}
