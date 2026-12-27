import "./db-utils";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import {
  courses,
  enrollments,
  lessonProgress,
  lessons,
  modules,
  notes,
  quizAttempts,
  quizQuestions,
  users,
} from "../src/lib/db/schema";
import { SEED_COURSES, type SeedCourse } from "../src/data/seed-catalog";
import { hashPassword } from "../src/lib/auth/password";

const force = process.argv.includes("--force");

function validateSeed(course: SeedCourse) {
  const problems: string[] = [];
  const lessonCount = course.lessons.length;
  let cursor = 0;
  course.lessons.forEach((lesson, index) => {
    const label = `${course.slug} lesson ${index + 1}`;
    if (lesson.startSeconds !== cursor) {
      problems.push(`${label}: expected startSeconds ${cursor}, got ${lesson.startSeconds}`);
    }
    if (lesson.endSeconds <= lesson.startSeconds) problems.push(`${label}: ends before it starts`);
    cursor = lesson.endSeconds;
    if (!lesson.title || !lesson.summary) problems.push(`${label}: missing title or summary`);
    if (lesson.keyPoints.length < 2) problems.push(`${label}: needs at least 2 key points`);
    if (lesson.quiz.length !== 2) problems.push(`${label}: expected exactly 2 quiz questions`);
    for (const q of lesson.quiz) {
      if (q.options.length !== 4) problems.push(`${label}: question "${q.prompt.slice(0, 30)}" needs 4 options`);
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) problems.push(`${label}: correctIndex out of range`);
      if (new Set(q.options).size !== q.options.length) problems.push(`${label}: duplicate options`);
      if (q.timestampSeconds < lesson.startSeconds || q.timestampSeconds >= lesson.endSeconds) {
        problems.push(`${label}: quiz timestamp ${q.timestampSeconds} outside lesson range`);
      }
    }
  });
  if (cursor !== course.durationSeconds) {
    problems.push(`${course.slug}: lessons end at ${cursor} but video lasts ${course.durationSeconds}`);
  }
  const covered = new Set<number>();
  for (const mod of course.modules) {
    if (!mod.lessonIndexes.length) problems.push(`${course.slug}: module "${mod.title}" has no lessons`);
    for (const idx of mod.lessonIndexes) {
      if (idx < 0 || idx >= lessonCount) problems.push(`${course.slug}: module references lesson ${idx} out of range`);
      if (covered.has(idx)) problems.push(`${course.slug}: lesson ${idx} is in more than one module`);
      covered.add(idx);
    }
  }
  for (let i = 0; i < lessonCount; i++) {
    if (!covered.has(i)) problems.push(`${course.slug}: lesson ${i} is not in any module`);
  }
  const placementByLesson = new Set<number>();
  for (const p of course.placement) {
    if (p.lessonIndex < 0 || p.lessonIndex >= lessonCount) problems.push(`${course.slug}: placement lesson index out of range`);
    if (placementByLesson.has(p.lessonIndex)) problems.push(`${course.slug}: duplicate placement lesson ${p.lessonIndex}`);
    placementByLesson.add(p.lessonIndex);
    if (p.options.length !== 4 || p.correctIndex < 0 || p.correctIndex >= p.options.length) {
      problems.push(`${course.slug}: placement question options invalid`);
    }
  }
  if (course.placement.length < 3) problems.push(`${course.slug}: needs at least 3 placement questions`);
  return problems;
}

async function seedCourse(seed: SeedCourse): Promise<"created" | "skipped" | "rebuilt"> {
  const existing = await db.select({ id: courses.id }).from(courses).where(eq(courses.slug, seed.slug)).limit(1);
  if (existing.length) {
    if (!force) return "skipped";
    await db.delete(courses).where(eq(courses.id, existing[0].id));
  }

  const now = new Date().toISOString();
  const courseId = randomUUID();

  await db.insert(courses).values({
    id: courseId,
    slug: seed.slug,
    ownerId: null,
    title: seed.title,
    subtitle: seed.subtitle,
    description: seed.description,
    category: seed.category,
    level: seed.level,
    youtubeId: seed.youtubeId,
    channelTitle: seed.channelTitle,
    thumbnailUrl: `https://i.ytimg.com/vi/${seed.youtubeId}/maxresdefault.jpg`,
    durationSeconds: seed.durationSeconds,
    isPublic: 1,
    status: "ready",
    source: "curated",
    generationNote:
      "Curated by PlayToCourse: lesson boundaries follow the creator's public chapters and the video's original sections.",
    featured: seed.featured ? 1 : 0,
    createdAt: now,
    updatedAt: now,
  });

  const lessonIds: string[] = [];

  for (let m = 0; m < seed.modules.length; m++) {
    const mod = seed.modules[m];
    const moduleId = randomUUID();
    await db.insert(modules).values({ id: moduleId, courseId, title: mod.title, position: m });

    for (const lessonIndex of mod.lessonIndexes) {
      const lesson = seed.lessons[lessonIndex];
      const lessonId = randomUUID();
      lessonIds[lessonIndex] = lessonId;

      await db.insert(lessons).values({
        id: lessonId,
        courseId,
        moduleId,
        title: lesson.title,
        summary: lesson.summary,
        notes: {
          summary: lesson.summary,
          keyPoints: lesson.keyPoints,
          keyTerms: lesson.keyTerms?.length ? lesson.keyTerms : undefined,
        },
        videoStartSeconds: lesson.startSeconds,
        durationSeconds: lesson.endSeconds - lesson.startSeconds,
        position: lessonIndex,
        createdAt: now,
      });

      if (lesson.quiz.length) {
        await db.insert(quizQuestions).values(
          lesson.quiz.map((q, index) => ({
            id: randomUUID(),
            courseId,
            lessonId,
            kind: "lesson",
            prompt: q.prompt,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            timestampSeconds: q.timestampSeconds,
            position: index,
          })),
        );
      }
    }
  }

  if (seed.placement.length) {
    await db.insert(quizQuestions).values(
      seed.placement.map((p, index) => ({
        id: randomUUID(),
        courseId,
        lessonId: lessonIds[p.lessonIndex],
        kind: "placement",
        prompt: p.prompt,
        options: p.options,
        correctIndex: p.correctIndex,
        explanation: p.explanation,
        timestampSeconds: 0,
        position: index,
      })),
    );
  }

  return existing.length ? "rebuilt" : "created";
}

async function seedDemoUser() {
  if (process.env.SEED_DEMO_USER !== "true") return;
  const email = "demo@playtocourse.local";
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) {
    console.log("• demo learner already exists (demo@playtocourse.local)");
    return;
  }

  const now = new Date().toISOString();
  const userId = randomUUID();
  await db.insert(users).values({
    id: userId,
    name: "Demo Learner",
    email,
    passwordHash: await hashPassword("PlayToCourse#2026"),
    dailyMinutes: 60,
    createdAt: now,
    updatedAt: now,
  });

  // Give the demo learner a realistic head start in the Python course.
  const python = await db.select().from(courses).where(eq(courses.slug, "python-for-beginners")).limit(1);
  if (python.length) {
    const course = python[0];
    const pythonLessons = await db
      .select()
      .from(lessons)
      .where(eq(lessons.courseId, course.id))
      .orderBy(lessons.position);

    await db.insert(enrollments).values({
      id: randomUUID(),
      userId,
      courseId: course.id,
      skippedLessonIds: [],
      lastLessonId: pythonLessons[1]?.id ?? null,
      createdAt: now,
      updatedAt: now,
    });

    const completedLesson = pythonLessons[0];
    if (completedLesson) {
      const completedAt = new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString();
      await db.insert(lessonProgress).values({
        id: randomUUID(),
        userId,
        courseId: course.id,
        lessonId: completedLesson.id,
        completedAt,
      });
      await db.insert(quizAttempts).values({
        id: randomUUID(),
        userId,
        courseId: course.id,
        lessonId: completedLesson.id,
        score: 2,
        total: 2,
        createdAt: completedAt,
      });
      await db.insert(notes).values({
        id: randomUUID(),
        userId,
        courseId: course.id,
        lessonId: completedLesson.id,
        body: "input() always returns a string — convert with int() or float() before doing maths.",
        timestampSeconds: 2906 + 20,
        createdAt: completedAt,
        updatedAt: completedAt,
      });
    }
  }
  console.log("✓ demo learner ready: demo@playtocourse.local / PlayToCourse#2026 (local use only)");
}

async function main() {
  const problems = SEED_COURSES.flatMap(validateSeed);
  if (problems.length) {
    console.error("Seed catalog has problems:");
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }

  for (const course of SEED_COURSES) {
    const result = await seedCourse(course);
    const lessonCount = course.lessons.length;
    const quizCount = course.lessons.reduce((sum, l) => sum + l.quiz.length, 0);
    console.log(`• ${result.padEnd(7)} ${course.slug} — ${lessonCount} lessons, ${quizCount} quiz questions, ${course.placement.length} placement`);
  }

  await seedDemoUser();
  console.log("Seed complete.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
