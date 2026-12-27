import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/ai";
import { SEED_COURSES, SEED_COURSE_COUNT, clock } from "@/data/seed-catalog";

describe("seed catalog", () => {
  it("contains the expected number of curated courses", () => {
    expect(SEED_COURSE_COUNT).toBeGreaterThanOrEqual(5);
    expect(SEED_COURSES).toHaveLength(SEED_COURSE_COUNT);
  });

  it("clock() parses m:ss and h:mm:ss stamps", () => {
    expect(clock("0:00")).toBe(0);
    expect(clock("12:30")).toBe(750);
    expect(clock("1:03:10")).toBe(3790);
    expect(() => clock("abc")).toThrow();
  });

  it("has unique slugs and unique YouTube video ids", () => {
    const slugs = SEED_COURSES.map((c) => c.slug);
    const ids = SEED_COURSES.map((c) => c.youtubeId);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(new Set(ids).size).toBe(ids.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{11}$/);
  });

  for (const course of SEED_COURSES) {
    describe(course.slug, () => {
      it("has complete, honest metadata", () => {
        expect(course.title.length).toBeGreaterThan(5);
        expect(course.subtitle.length).toBeGreaterThan(10);
        expect(course.description.length).toBeGreaterThan(40);
        expect(course.channelTitle.length).toBeGreaterThan(1);
        expect(course.durationSeconds).toBeGreaterThan(300);
        expect(CATEGORIES).toContain(course.category);
        expect(["Beginner", "Intermediate", "Advanced"]).toContain(course.level);
      });

      it("covers the whole video with contiguous, non-overlapping lessons", () => {
        expect(course.lessons.length).toBeGreaterThanOrEqual(3);
        let cursor = 0;
        for (const lesson of course.lessons) {
          expect(lesson.startSeconds).toBe(cursor);
          expect(lesson.endSeconds).toBeGreaterThan(lesson.startSeconds);
          // Every lesson is a meaningful sitting (at least two minutes).
          expect(lesson.endSeconds - lesson.startSeconds).toBeGreaterThanOrEqual(120);
          expect(lesson.title.length).toBeGreaterThan(3);
          expect(lesson.summary.length).toBeGreaterThan(20);
          expect(lesson.keyPoints.length).toBeGreaterThanOrEqual(2);
          cursor = lesson.endSeconds;
        }
        expect(cursor).toBe(course.durationSeconds);
      });

      it("gives every lesson exactly two fair quiz questions with valid timestamps", () => {
        for (const lesson of course.lessons) {
          expect(lesson.quiz).toHaveLength(2);
          for (const q of lesson.quiz) {
            expect(q.prompt.length).toBeGreaterThan(10);
            expect(q.options).toHaveLength(4);
            expect(new Set(q.options).size).toBe(4);
            for (const option of q.options) expect(option.trim().length).toBeGreaterThan(0);
            expect(q.correctIndex).toBeGreaterThanOrEqual(0);
            expect(q.correctIndex).toBeLessThan(4);
            expect(q.explanation.length).toBeGreaterThan(10);
            expect(q.timestampSeconds).toBeGreaterThanOrEqual(lesson.startSeconds);
            expect(q.timestampSeconds).toBeLessThan(lesson.endSeconds);
          }
        }
      });

      it("maps every lesson into exactly one module", () => {
        const seen = new Set<number>();
        expect(course.modules.length).toBeGreaterThanOrEqual(2);
        for (const mod of course.modules) {
          expect(mod.title.length).toBeGreaterThan(2);
          expect(mod.lessonIndexes.length).toBeGreaterThan(0);
          for (const idx of mod.lessonIndexes) {
            expect(idx).toBeGreaterThanOrEqual(0);
            expect(idx).toBeLessThan(course.lessons.length);
            expect(seen.has(idx)).toBe(false);
            seen.add(idx);
          }
        }
        expect(seen.size).toBe(course.lessons.length);
      });

      it("ships 3–5 placement questions mapped to distinct lessons", () => {
        expect(course.placement.length).toBeGreaterThanOrEqual(3);
        expect(course.placement.length).toBeLessThanOrEqual(5);
        const mapped = new Set<number>();
        for (const p of course.placement) {
          expect(p.lessonIndex).toBeGreaterThanOrEqual(0);
          expect(p.lessonIndex).toBeLessThan(course.lessons.length);
          expect(mapped.has(p.lessonIndex)).toBe(false);
          mapped.add(p.lessonIndex);
          expect(p.prompt.length).toBeGreaterThan(10);
          expect(p.options).toHaveLength(4);
          expect(new Set(p.options).size).toBe(4);
          expect(p.correctIndex).toBeGreaterThanOrEqual(0);
          expect(p.correctIndex).toBeLessThan(4);
          expect(p.explanation.length).toBeGreaterThan(10);
        }
      });
    });
  }
});
