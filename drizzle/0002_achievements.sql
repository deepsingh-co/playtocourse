CREATE TABLE IF NOT EXISTS achievements (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  stars INTEGER NOT NULL DEFAULT 3,
  note TEXT NOT NULL DEFAULT '',
  completed_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS achievements_user_course_uq ON achievements (user_id, course_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS achievements_user_idx ON achievements (user_id, completed_at);
