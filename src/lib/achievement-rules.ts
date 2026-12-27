/**
 * Pure achievement rules — no database or server imports, so they can be unit tested
 * and shared between the API routes, the learn page and the UI.
 */

/** Every finished course earns the full trio of stars. */
export const ACHIEVEMENT_STARS = 3;

/** Lightweight achievement payload returned by the progress + placement APIs and the learn page. */
export type AchievementSummary = {
  id: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  stars: number;
  note: string;
  completedAt: string;
};

const NOTE_TEMPLATES = [
  "You did it! Every lesson in “{title}” is done. That isn’t luck — that’s showing up, one lesson at a time.",
  "Course complete! You turned “{title}” from a video you meant to watch into something you actually know.",
  "Look at you go — “{title}” is finished! Take a bow, stretch your shoulders and enjoy the win.",
  "Finished! You stayed curious through the tricky bits and made it to the end of “{title}”. Be proud of that.",
  "That’s a wrap on “{title}”! You made time for something you wanted to learn, and it paid off.",
  "You finished “{title}”! Keep this feeling handy — this is exactly what finishing looks like.",
];

/** Stable 32-bit hash used to pick a note deterministically for a learner + course. */
export function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  return hash;
}

/** Picks one of the happy completion notes deterministically for a learner + course. */
export function pickAchievementNote(courseTitle: string, seed = 0): string {
  const safeSeed = Number.isFinite(seed) ? Math.abs(Math.trunc(seed)) : 0;
  const template = NOTE_TEMPLATES[safeSeed % NOTE_TEMPLATES.length];
  return template.replace("{title}", courseTitle);
}

/**
 * Pure completion rule for earning a trophy. Matches the planner's "completion wins" logic:
 * - At least one lesson must be active (not skipped by placement). A learner who places out
 *   of the entire course without completing any lesson has not finished a course to celebrate.
 * - Every active lesson must be completed. A lesson counts as completed even if a later
 *   placement check also marked it as known.
 */
export function hasEarnedAchievement(
  courseLessons: { id: string }[],
  completedIds: Iterable<string>,
  skippedIds: Iterable<string> = [],
): boolean {
  const completed = new Set(completedIds);
  const skipped = new Set(skippedIds);
  const active = courseLessons.filter((lesson) => !skipped.has(lesson.id) || completed.has(lesson.id));
  if (active.length === 0) return false;
  return active.every((lesson) => completed.has(lesson.id));
}
