import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENT_STARS,
  hasEarnedAchievement,
  hashString,
  pickAchievementNote,
} from "@/lib/achievement-rules";

const lessons = [{ id: "a" }, { id: "b" }, { id: "c" }];

describe("hasEarnedAchievement", () => {
  it("awards the trophy when every lesson is completed", () => {
    expect(hasEarnedAchievement(lessons, ["a", "b", "c"])).toBe(true);
  });

  it("does not award while any lesson is still unfinished", () => {
    expect(hasEarnedAchievement(lessons, ["a", "b"])).toBe(false);
    expect(hasEarnedAchievement(lessons, [])).toBe(false);
  });

  it("counts skipped lessons as done when the rest are completed", () => {
    expect(hasEarnedAchievement(lessons, ["a"], ["b", "c"])).toBe(true);
    expect(hasEarnedAchievement(lessons, ["a", "b"], ["c"])).toBe(true);
  });

  it("never awards when the whole course was skipped without completing a lesson", () => {
    expect(hasEarnedAchievement(lessons, [], ["a", "b", "c"])).toBe(false);
  });

  it("completion wins over a later skip: a completed lesson stays active and counts", () => {
    // One completed lesson + placement covering every other lesson finishes the course.
    expect(hasEarnedAchievement(lessons, ["a"], ["a", "b", "c"])).toBe(true);
    expect(hasEarnedAchievement(lessons, ["a", "b"], ["a", "b", "c"])).toBe(true);
    // A completed lesson is never treated as skipped-only, even if listed in both.
    expect(hasEarnedAchievement(lessons, ["a"], ["a", "b"])).toBe(false);
  });

  it("never awards an empty course", () => {
    expect(hasEarnedAchievement([], [])).toBe(false);
    expect(hasEarnedAchievement([], [], [])).toBe(false);
  });

  it("ignores completed ids that are not part of the course", () => {
    expect(hasEarnedAchievement(lessons, ["a", "b", "c", "zzz"])).toBe(true);
    expect(hasEarnedAchievement(lessons, ["a", "zzz"])).toBe(false);
  });

  it("accepts Sets as well as arrays", () => {
    expect(hasEarnedAchievement(lessons, new Set(["a", "b", "c"]), new Set())).toBe(true);
  });
});

describe("pickAchievementNote", () => {
  it("always produces a happy note that names the course", () => {
    const title = "Python for Beginners: The Full Course";
    for (let seed = 0; seed < 40; seed++) {
      const note = pickAchievementNote(title, seed);
      expect(note).toContain(title);
      expect(note).not.toContain("{title}");
      expect(note.length).toBeGreaterThan(40);
    }
  });

  it("is deterministic for the same seed and varies across seeds", () => {
    const title = "Learn SQL";
    expect(pickAchievementNote(title, 7)).toBe(pickAchievementNote(title, 7));
    const distinct = new Set(Array.from({ length: 12 }, (_, seed) => pickAchievementNote(title, seed)));
    expect(distinct.size).toBeGreaterThan(1);
  });

  it("handles negative and fractional seeds safely", () => {
    const title = "Course";
    expect(pickAchievementNote(title, -3)).toBe(pickAchievementNote(title, 3));
    expect(pickAchievementNote(title, 2.9)).toBe(pickAchievementNote(title, 2));
    expect(pickAchievementNote(title, Number.NaN)).toContain(title);
  });
});

describe("achievement constants and hashing", () => {
  it("awards three stars per finished course", () => {
    expect(ACHIEVEMENT_STARS).toBe(3);
  });

  it("hashes the same input to the same unsigned 32-bit value", () => {
    const a = hashString("user-1:course-1");
    expect(a).toBe(hashString("user-1:course-1"));
    expect(Number.isInteger(a)).toBe(true);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThanOrEqual(0xffffffff);
    expect(a).not.toBe(hashString("user-2:course-1"));
  });
});
