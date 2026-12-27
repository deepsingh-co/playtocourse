import { describe, expect, it } from "vitest";
import { buildStudyPlan, courseProgressPercent, type PlanLesson } from "@/lib/planner";

function lesson(id: string, durationSeconds: number, position: number): PlanLesson {
  return { id, title: `Lesson ${id}`, durationSeconds, position };
}

describe("buildStudyPlan", () => {
  it("packs lessons into days that fit the daily pace", () => {
    const lessons = [lesson("a", 600, 0), lesson("b", 900, 1), lesson("c", 1200, 2), lesson("d", 300, 3)];
    const plan = buildStudyPlan(lessons, 30); // 1800s/day
    expect(plan.days).toHaveLength(2);
    expect(plan.days[0].lessons.map((l) => l.id)).toEqual(["a", "b"]);
    expect(plan.days[0].totalSeconds).toBe(1500);
    // c would push day 1 to 2700s > 1800s, so it starts day 2
    expect(plan.days[1].lessons.map((l) => l.id)).toEqual(["c", "d"]);
    expect(plan.days[1].totalSeconds).toBe(1500);
    expect(plan.nextLesson?.id).toBe("a");
    expect(plan.totalCount).toBe(4);
    expect(plan.remainingCount).toBe(4);
    expect(plan.remainingSeconds).toBe(3000);
  });

  it("gives a lesson longer than the pace its own day", () => {
    const lessons = [lesson("short", 300, 0), lesson("huge", 5400, 1), lesson("tail", 300, 2)];
    const plan = buildStudyPlan(lessons, 30);
    expect(plan.days.map((d) => d.lessons.map((l) => l.id))).toEqual([["short"], ["huge"], ["tail"]]);
  });

  it("orders lessons by position regardless of input order", () => {
    const lessons = [lesson("c", 300, 2), lesson("a", 300, 0), lesson("b", 300, 1)];
    const plan = buildStudyPlan(lessons, 60);
    expect(plan.remainingLessons.map((l) => l.id)).toEqual(["a", "b", "c"]);
  });

  it("treats very short lessons as at least one minute when packing", () => {
    // Without the one-minute minimum, six 10-second lessons would fit in a 60s day.
    const tiny = Array.from({ length: 5 }, (_, i) => lesson(`t${i}`, 10, i));
    const atOneMinute = buildStudyPlan(tiny, 1);
    expect(atOneMinute.days).toHaveLength(5);
    expect(atOneMinute.days.every((d) => d.lessons.length === 1)).toBe(true);
    expect(atOneMinute.days[0].totalSeconds).toBe(60);

    const atTwoMinutes = buildStudyPlan(tiny, 2);
    expect(atTwoMinutes.days.map((d) => d.lessons.length)).toEqual([2, 2, 1]);
    // Reported remaining time still uses the real durations, not the clamped weight.
    expect(atTwoMinutes.remainingSeconds).toBe(50);
  });

  it("excludes completed and skipped lessons from the plan", () => {
    const lessons = [lesson("a", 600, 0), lesson("b", 600, 1), lesson("c", 600, 2), lesson("d", 600, 3)];
    const plan = buildStudyPlan(lessons, 30, { completedIds: ["a", "c"], skippedIds: ["b"] });
    expect(plan.remainingLessons.map((l) => l.id)).toEqual(["d"]);
    expect(plan.days).toHaveLength(1);
    expect(plan.completedCount).toBe(2);
    expect(plan.skippedCount).toBe(1);
    expect(plan.remainingCount).toBe(1);
    expect(plan.nextLesson?.id).toBe("d");
  });

  it("keeps completion when a lesson is both completed and marked skipped by placement", () => {
    const lessons = [lesson("a", 600, 0), lesson("b", 600, 1)];
    const plan = buildStudyPlan(lessons, 30, { completedIds: ["a"], skippedIds: ["a"] });
    expect(plan.completedCount).toBe(1);
    expect(plan.skippedCount).toBe(0);
    expect(plan.remainingCount).toBe(1);
    expect(plan.nextLesson?.id).toBe("b");
  });

  it("returns an empty plan when everything is done", () => {
    const lessons = [lesson("a", 600, 0), lesson("b", 600, 1)];
    const plan = buildStudyPlan(lessons, 30, { completedIds: ["a", "b"] });
    expect(plan.days).toEqual([]);
    expect(plan.remainingLessons).toEqual([]);
    expect(plan.nextLesson).toBeNull();
    expect(plan.remainingSeconds).toBe(0);
    expect(plan.totalCount).toBe(2);
    expect(plan.completedCount).toBe(2);
  });

  it("handles an empty course and tiny paces safely", () => {
    const empty = buildStudyPlan([], 60);
    expect(empty.days).toEqual([]);
    expect(empty.nextLesson).toBeNull();
    const tiny = buildStudyPlan([lesson("a", 120, 0)], 0);
    expect(tiny.days).toHaveLength(1);
  });
});

describe("courseProgressPercent", () => {
  const lessons = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];

  it("computes percentage over active lessons", () => {
    expect(courseProgressPercent(lessons, [])).toBe(0);
    expect(courseProgressPercent(lessons, ["a"])).toBe(25);
    expect(courseProgressPercent(lessons, ["a", "b"])).toBe(50);
    expect(courseProgressPercent(lessons, ["a", "b", "c", "d"])).toBe(100);
  });

  it("excludes skipped lessons from the denominator", () => {
    expect(courseProgressPercent(lessons, ["a"], ["b", "c"])).toBe(50);
    expect(courseProgressPercent(lessons, ["a", "d"], ["b"])).toBe(67);
  });

  it("never lowers progress when a completed lesson is also skipped", () => {
    // a is completed AND skipped: completion wins, so a stays in the plan as done.
    // b is skipped, c and d remain → 1 of 3 active lessons done.
    expect(courseProgressPercent(lessons, ["a"], ["a", "b"])).toBe(33);
    // Even if a later placement check marked every lesson as known, completed lessons still count.
    expect(courseProgressPercent(lessons, ["a"], ["a", "b", "c", "d"])).toBe(100);
    // a and b are done; c and d still remain, so the course is half finished.
    expect(courseProgressPercent(lessons, ["a", "b"], ["a", "b"])).toBe(50);
  });

  it("returns 100 when every lesson is skipped or the course is empty", () => {
    expect(courseProgressPercent(lessons, [], ["a", "b", "c", "d"])).toBe(100);
    expect(courseProgressPercent([], [])).toBe(100);
  });
});
