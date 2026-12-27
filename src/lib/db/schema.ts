import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export type LessonNotes = {
  summary: string;
  keyPoints: string[];
  keyTerms?: { term: string; definition: string }[];
  takeaway?: string;
};

export type UserRow = typeof users.$inferSelect;
export type CourseRow = typeof courses.$inferSelect;
export type ModuleRow = typeof modules.$inferSelect;
export type LessonRow = typeof lessons.$inferSelect;
export type QuizQuestionRow = typeof quizQuestions.$inferSelect;
export type EnrollmentRow = typeof enrollments.$inferSelect;
export type NoteRow = typeof notes.$inferSelect;
export type AchievementRow = typeof achievements.$inferSelect;

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  dailyMinutes: integer("daily_minutes").notNull().default(60),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: integer("expires_at").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)],
);

export const rateLimits = sqliteTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  resetAt: integer("reset_at").notNull(),
});

export const courses = sqliteTable(
  "courses",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    ownerId: text("owner_id").references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull().default(""),
    description: text("description").notNull().default(""),
    category: text("category").notNull().default("General"),
    level: text("level").notNull().default("Beginner"),
    youtubeId: text("youtube_id").notNull(),
    channelTitle: text("channel_title").notNull(),
    thumbnailUrl: text("thumbnail_url").notNull(),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    isPublic: integer("is_public").notNull().default(0),
    status: text("status").notNull().default("ready"),
    source: text("source").notNull().default("imported"),
    generationNote: text("generation_note").notNull().default(""),
    featured: integer("featured").notNull().default(0),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    index("courses_public_idx").on(table.isPublic, table.featured),
    index("courses_owner_idx").on(table.ownerId),
    index("courses_youtube_idx").on(table.youtubeId),
  ],
);

export const modules = sqliteTable(
  "modules",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    position: integer("position").notNull().default(0),
  },
  (table) => [index("modules_course_idx").on(table.courseId, table.position)],
);

export const lessons = sqliteTable(
  "lessons",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    moduleId: text("module_id")
      .notNull()
      .references(() => modules.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    summary: text("summary").notNull().default(""),
    notes: text("notes", { mode: "json" }).$type<LessonNotes>().notNull(),
    videoStartSeconds: integer("video_start_seconds").notNull().default(0),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    position: integer("position").notNull().default(0),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("lessons_course_idx").on(table.courseId, table.position)],
);

export const quizQuestions = sqliteTable(
  "quiz_questions",
  {
    id: text("id").primaryKey(),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    kind: text("kind").notNull().default("lesson"),
    prompt: text("prompt").notNull(),
    options: text("options", { mode: "json" }).$type<string[]>().notNull(),
    correctIndex: integer("correct_index").notNull(),
    explanation: text("explanation").notNull().default(""),
    timestampSeconds: integer("timestamp_seconds").notNull().default(0),
    position: integer("position").notNull().default(0),
  },
  (table) => [
    index("quiz_questions_lesson_idx").on(table.lessonId, table.kind, table.position),
    index("quiz_questions_course_idx").on(table.courseId, table.kind),
  ],
);

export const enrollments = sqliteTable(
  "enrollments",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    skippedLessonIds: text("skipped_lesson_ids", { mode: "json" }).$type<string[]>().notNull(),
    lastLessonId: text("last_lesson_id"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [uniqueIndex("enrollments_user_course_uq").on(table.userId, table.courseId)],
);

export const lessonProgress = sqliteTable(
  "lesson_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    completedAt: text("completed_at").notNull(),
  },
  (table) => [
    uniqueIndex("lesson_progress_user_lesson_uq").on(table.userId, table.lessonId),
    index("lesson_progress_user_course_idx").on(table.userId, table.courseId),
  ],
);

export const quizAttempts = sqliteTable(
  "quiz_attempts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    total: integer("total").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("quiz_attempts_user_course_idx").on(table.userId, table.courseId)],
);

export const notes = sqliteTable(
  "notes",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    timestampSeconds: integer("timestamp_seconds").notNull().default(0),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [index("notes_user_idx").on(table.userId, table.createdAt)],
);

/**
 * One trophy per learner per finished course. Earned once, never revoked if a
 * lesson is later undone — the achievement record is the learner's trophy shelf.
 */
export const achievements = sqliteTable(
  "achievements",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    stars: integer("stars").notNull().default(3),
    note: text("note").notNull().default(""),
    completedAt: text("completed_at").notNull(),
  },
  (table) => [
    uniqueIndex("achievements_user_course_uq").on(table.userId, table.courseId),
    index("achievements_user_idx").on(table.userId, table.completedAt),
  ],
);
