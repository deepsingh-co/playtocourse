export type PlanLesson = {
  id: string;
  title: string;
  durationSeconds: number;
  position: number;
  moduleTitle?: string;
};

export type StudyPlanDay<T extends PlanLesson = PlanLesson> = {
  day: number;
  lessons: T[];
  totalSeconds: number;
};

export type StudyPlan<T extends PlanLesson = PlanLesson> = {
  days: StudyPlanDay<T>[];
  remainingLessons: T[];
  remainingSeconds: number;
  remainingCount: number;
  completedCount: number;
  skippedCount: number;
  totalCount: number;
  nextLesson: T | null;
};

/**
 * Splits the remaining lessons of a course into day-by-day plans at the
 * learner's chosen daily pace. Completed and skipped lessons are left out.
 * A single lesson longer than the pace still gets its own day.
 *
 * A lesson can be both completed and skipped (e.g. finished first, then
 * answered correctly on a placement check). Completion wins: it stays counted
 * as completed and is not counted as skipped, so progress never goes backwards.
 */
export function buildStudyPlan<T extends PlanLesson>(
  lessons: T[],
  paceMinutes: number,
  options: { skippedIds?: Iterable<string>; completedIds?: Iterable<string> } = {},
): StudyPlan<T> {
  const skipped = new Set(options.skippedIds ?? []);
  const completed = new Set(options.completedIds ?? []);
  const paceSeconds = Math.max(1, paceMinutes) * 60;

  const ordered = [...lessons].sort((a, b) => a.position - b.position);
  const remaining = ordered.filter((l) => !skipped.has(l.id) && !completed.has(l.id));

  const days: StudyPlanDay<T>[] = [];
  let current: StudyPlanDay<T> | null = null;

  for (const lesson of remaining) {
    const weight = Math.max(lesson.durationSeconds, 60);
    if (!current || (current.lessons.length > 0 && current.totalSeconds + weight > paceSeconds)) {
      current = { day: days.length + 1, lessons: [], totalSeconds: 0 };
      days.push(current);
    }
    current.lessons.push(lesson);
    current.totalSeconds += weight;
  }

  return {
    days,
    remainingLessons: remaining,
    remainingSeconds: remaining.reduce((sum, l) => sum + Math.max(l.durationSeconds, 0), 0),
    remainingCount: remaining.length,
    completedCount: ordered.filter((l) => completed.has(l.id)).length,
    skippedCount: ordered.filter((l) => skipped.has(l.id) && !completed.has(l.id)).length,
    totalCount: ordered.length,
    nextLesson: remaining[0] ?? null,
  };
}

export function courseProgressPercent(
  lessons: Pick<PlanLesson, "id">[],
  completedIds: Iterable<string>,
  skippedIds: Iterable<string> = [],
): number {
  const skipped = new Set(skippedIds);
  const completed = new Set(completedIds);
  if (lessons.length === 0) return 100;
  // A completed lesson counts even if a later placement check also marked it as known.
  const active = lessons.filter((l) => !skipped.has(l.id) || completed.has(l.id));
  if (active.length === 0) return 100;
  const done = active.filter((l) => completed.has(l.id)).length;
  return Math.round((done / active.length) * 100);
}
