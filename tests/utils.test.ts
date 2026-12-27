import { describe, expect, it } from "vitest";
import {
  clamp,
  cn,
  dayKey,
  formatClock,
  formatDuration,
  greeting,
  hostFromUrl,
  initials,
  lastNDays,
  parseTimestamp,
  pluralize,
  safeNextPath,
  slugify,
} from "@/lib/utils";

describe("safeNextPath", () => {
  it("keeps same-origin absolute paths", () => {
    expect(safeNextPath("/learn/python-for-beginners?lesson=abc")).toBe("/learn/python-for-beginners?lesson=abc");
    expect(safeNextPath("/dashboard")).toBe("/dashboard");
    expect(safeNextPath("/notes?x=1#top")).toBe("/notes?x=1#top");
  });

  it.each([
    "https://evil.com",
    "http://evil.com/dashboard",
    "//evil.com",
    "//evil.com/dashboard",
    "/\\evil.com",
    "/\\/evil.com",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "dashboard",
    "/dash\nboard",
    "/dash\r\nboard",
    "/dash\0board",
  ])("rejects unsafe redirect target %j", (value) => {
    expect(safeNextPath(value)).toBe("/dashboard");
    expect(safeNextPath(value, "/")).toBe("/");
  });

  it("uses the fallback for empty values", () => {
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath(undefined)).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
    expect(safeNextPath("", "/courses")).toBe("/courses");
  });
});

describe("formatting helpers", () => {
  it("formatDuration", () => {
    expect(formatDuration(0)).toBe("1 sec");
    expect(formatDuration(-20)).toBe("1 sec");
    expect(formatDuration(45)).toBe("45 sec");
    expect(formatDuration(90)).toBe("1 min");
    expect(formatDuration(270)).toBe("4 min");
    expect(formatDuration(3600)).toBe("1h");
    expect(formatDuration(3660)).toBe("1h 01m");
    expect(formatDuration(15960)).toBe("4h 26m");
  });

  it("formatClock", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(65)).toBe("1:05");
    expect(formatClock(3599)).toBe("59:59");
    expect(formatClock(3661)).toBe("1:01:01");
    expect(formatClock(-5)).toBe("0:00");
  });

  it("parseTimestamp", () => {
    expect(parseTimestamp("1:02:03")).toBe(3723);
    expect(parseTimestamp("02:03")).toBe(123);
    expect(parseTimestamp(" 10:00 ")).toBe(600);
    expect(parseTimestamp("1")).toBeNull();
    expect(parseTimestamp("abc")).toBeNull();
    expect(parseTimestamp("1:2:3:4")).toBeNull();
    expect(parseTimestamp("-1:00")).toBeNull();
    expect(parseTimestamp("1:99x")).toBeNull();
    expect(parseTimestamp("")).toBeNull();
  });

  it("slugify", () => {
    expect(slugify("  Héllo, World!  ")).toBe("hello-world");
    expect(slugify("Python for Beginners — Full Course")).toBe("python-for-beginners-full-course");
    expect(slugify("C++ & SQL: Part 2")).toBe("c-sql-part-2");
    expect(slugify("don't stop")).toBe("dont-stop");
    expect(slugify("!!!")).toBe("");
    const long = slugify("a".repeat(100) + " " + "b".repeat(30));
    expect(long.length).toBeLessThanOrEqual(70);
    expect(long.endsWith("-")).toBe(false);
  });

  it("misc helpers", () => {
    expect(initials("Ada Lovelace")).toBe("AL");
    expect(initials("  ")).toBe("PC");
    expect(initials("Cher")).toBe("C");
    expect(initials("grace brewster hopper")).toBe("GB");

    expect(pluralize(1, "lesson")).toBe("lesson");
    expect(pluralize(0, "lesson")).toBe("lessons");
    expect(pluralize(2, "quiz", "quizzes")).toBe("quizzes");

    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);

    expect(hostFromUrl("https://www.Example.com/path")).toBe("example.com");
    expect(hostFromUrl("not a url")).toBe("");
  });

  it("day helpers", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
    const days = lastNDays(7);
    expect(days).toHaveLength(7);
    expect(days[6]).toBe(dayKey());
    expect(new Set(days).size).toBe(7);
  });

  it("greeting changes through the day", () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe("Good morning");
    expect(greeting(new Date(2026, 0, 1, 13))).toBe("Good afternoon");
    expect(greeting(new Date(2026, 0, 1, 20))).toBe("Good evening");
  });

  it("cn merges conflicting tailwind classes", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
    expect(cn("text-ink", false && "hidden", "font-semibold")).toBe("text-ink font-semibold");
  });
});
