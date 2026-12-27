import { describe, expect, it } from "vitest";
import {
  buildGuideCourse,
  guessCategory,
  normalizeAiCourse,
  normalizeCategory,
  normalizeLevel,
} from "@/lib/ai";
import type { YouTubeVideoData } from "@/lib/youtube";

function video(overrides: Partial<YouTubeVideoData> = {}): YouTubeVideoData {
  return {
    videoId: "dQw4w9WgXcQ",
    title: "Python Full Course for Beginners",
    channelTitle: "Example Channel",
    description: "A description",
    durationSeconds: 3600,
    thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    chapters: [],
    transcript: null,
    transcriptLanguage: null,
    ...overrides,
  };
}

const validQuestion = {
  prompt: "What does len() return?",
  options: ["The number of items", "The last item", "The type", "A copy"],
  correctIndex: 0,
  explanation: "len() counts items in a sequence.",
  timestampSeconds: 120,
};

const validRawCourse = {
  subtitle: "Learn Python from scratch.",
  description: "Write real programs.",
  category: "python programming",
  level: "beginner friendly",
  lessons: [
    {
      module: "Basics",
      title: "  Getting   started ",
      startSeconds: 0,
      endSeconds: 600,
      summary: "Install Python and run your first script.",
      keyPoints: ["Install Python", "Run a script"],
      keyTerms: [{ term: "REPL", definition: "Interactive Python prompt." }],
      quiz: [validQuestion],
    },
    {
      module: "Basics",
      title: "Variables",
      startSeconds: 600,
      endSeconds: 1200,
      summary: "Store values in variables.",
      keyPoints: [],
      quiz: [],
    },
  ],
  placement: [
    {
      lessonIndex: 0,
      prompt: "How do you run a Python file?",
      options: ["python file.py", "run file.py", "open file.py", "exec file.py"],
      correctIndex: 0,
      explanation: "Use the python interpreter.",
    },
  ],
};

describe("category and level normalisation", () => {
  it("maps free-form categories to the fixed list", () => {
    expect(normalizeCategory("Python")).toBe("Python");
    expect(normalizeCategory("react frontend")).toBe("Web Development");
    expect(normalizeCategory("Databases & SQL")).toBe("Data & SQL");
    expect(normalizeCategory("machine learning")).toBe("AI & ML");
    expect(normalizeCategory("Figma UX")).toBe("Design");
    expect(normalizeCategory("Git and DevOps")).toBe("Developer Tools");
    expect(normalizeCategory("cooking")).toBe("General");
    expect(guessCategory("SQL for data analysts")).toBe("Data & SQL");
    expect(guessCategory("Bricolage")).toBe("General");
  });

  it("maps levels", () => {
    expect(normalizeLevel("Advanced")).toBe("Advanced");
    expect(normalizeLevel("intermediate level")).toBe("Intermediate");
    expect(normalizeLevel("Beginner")).toBe("Beginner");
    expect(normalizeLevel("unknown")).toBe("Beginner");
  });
});

describe("normalizeAiCourse", () => {
  it("accepts and cleans a well-formed model response", () => {
    const course = normalizeAiCourse(validRawCourse, 3600);
    expect(course).not.toBeNull();
    expect(course?.mode).toBe("ai");
    expect(course?.category).toBe("Python");
    expect(course?.level).toBe("Beginner");
    expect(course?.lessons).toHaveLength(2);
    expect(course?.lessons[0].title).toBe("Getting started");
    expect(course?.lessons[0].quiz).toHaveLength(1);
    // empty keyPoints fall back to the lesson summary
    expect(course?.lessons[1].keyPoints).toEqual(["Store values in variables."]);
    // missing module defaults
    expect(course?.placement).toHaveLength(1);
    expect(course?.placement[0].lessonIndex).toBe(0);
  });

  it("returns null for malformed input or too few valid lessons", () => {
    expect(normalizeAiCourse(null, 3600)).toBeNull();
    expect(normalizeAiCourse("nope", 3600)).toBeNull();
    expect(normalizeAiCourse({ ...validRawCourse, lessons: [] }, 3600)).toBeNull();
    expect(normalizeAiCourse({ ...validRawCourse, lessons: [validRawCourse.lessons[0]] }, 3600)).toBeNull();
    // Lessons with empty titles/summaries are dropped before counting.
    const broken = {
      ...validRawCourse,
      lessons: [
        { ...validRawCourse.lessons[0], title: "   " },
        { ...validRawCourse.lessons[1], summary: "" },
      ],
    };
    expect(normalizeAiCourse(broken, 3600)).toBeNull();
  });

  it("clamps timestamps into the video and keeps lessons sorted", () => {
    const raw = {
      ...validRawCourse,
      lessons: [
        { ...validRawCourse.lessons[1], startSeconds: 900, endSeconds: 99999 },
        { ...validRawCourse.lessons[0], startSeconds: -50, endSeconds: -10 },
      ],
    };
    const course = normalizeAiCourse(raw, 3600);
    expect(course?.lessons.map((l) => l.title)).toEqual(["Getting started", "Variables"]);
    const first = course!.lessons[0];
    expect(first.startSeconds).toBe(0);
    expect(first.endSeconds).toBe(1);
    const second = course!.lessons[1];
    expect(second.startSeconds).toBe(900);
    expect(second.endSeconds).toBe(3600);
  });

  it("drops unfair quiz questions instead of crashing", () => {
    const raw = {
      ...validRawCourse,
      lessons: [
        {
          ...validRawCourse.lessons[0],
          quiz: [
            validQuestion,
            { ...validQuestion, correctIndex: 9 },
            { ...validQuestion, correctIndex: -1 },
            { ...validQuestion, options: ["only one"] },
            { ...validQuestion, prompt: "   " },
            { ...validQuestion, prompt: "Second good question" },
            { ...validQuestion, prompt: "Third good question" },
            { ...validQuestion, prompt: "Fourth good question" },
          ],
        },
        validRawCourse.lessons[1],
      ],
    };
    const course = normalizeAiCourse(raw, 3600);
    expect(course?.lessons[0].quiz).toHaveLength(3);
    expect(course?.lessons[0].quiz.every((q) => q.prompt !== "   ")).toBe(true);
    expect(course?.lessons[0].quiz.every((q) => q.correctIndex >= 0 && q.correctIndex < q.options.length)).toBe(true);
    expect(course?.lessons[0].quiz.every((q) => q.prompt.length <= 300)).toBe(true);
  });

  it("validates placement questions: range, duplicates and option sanity", () => {
    const raw = {
      ...validRawCourse,
      placement: [
        { ...validRawCourse.placement[0], lessonIndex: 0 },
        { ...validRawCourse.placement[0], lessonIndex: 0, prompt: "Duplicate lesson" },
        { ...validRawCourse.placement[0], lessonIndex: 5 },
        { ...validRawCourse.placement[0], lessonIndex: -1 },
        { ...validRawCourse.placement[0], lessonIndex: 1, correctIndex: 7 },
        { ...validRawCourse.placement[0], lessonIndex: 1, prompt: "Second lesson check" },
      ],
    };
    const course = normalizeAiCourse(raw, 3600);
    expect(course?.placement.map((p) => p.lessonIndex)).toEqual([0, 1]);
    expect(course?.placement[1].prompt).toBe("Second lesson check");
  });

  it("caps lessons at 12 and placement questions at 6", () => {
    const lessons = Array.from({ length: 20 }, (_, i) => ({
      ...validRawCourse.lessons[0],
      title: `Lesson ${i + 1}`,
      startSeconds: i * 100,
      endSeconds: i * 100 + 100,
      quiz: [],
    }));
    const placement = Array.from({ length: 10 }, (_, i) => ({
      ...validRawCourse.placement[0],
      lessonIndex: i,
      prompt: `Check ${i}`,
    }));
    const course = normalizeAiCourse({ ...validRawCourse, lessons, placement }, 3600);
    expect(course?.lessons).toHaveLength(12);
    expect(course?.placement).toHaveLength(6);
  });

  it("falls back to safe defaults for subtitle and unknown category/level", () => {
    const course = normalizeAiCourse(
      { ...validRawCourse, subtitle: "  ", category: "underwater basket weaving", level: "wizard" },
      3600,
    );
    expect(course?.subtitle).toBe("A focused course built from a YouTube video.");
    expect(course?.category).toBe("General");
    expect(course?.level).toBe("Beginner");
  });
});

describe("buildGuideCourse", () => {
  it("uses the creator's chapters when there are at least three", () => {
    const chapters = [
      { startSeconds: 0, title: "Intro" },
      { startSeconds: 300, title: "Setup" },
      { startSeconds: 900, title: "First program" },
      { startSeconds: 1800, title: "Loops" },
      { startSeconds: 2700, title: "Wrap up" },
    ];
    const course = buildGuideCourse(video({ durationSeconds: 3600, chapters }));
    expect(course.mode).toBe("guide");
    expect(course.lessons.length).toBeGreaterThanOrEqual(3);
    expect(course.lessons.length).toBeLessThanOrEqual(8);
    expect(course.lessons[0].startSeconds).toBe(0);
    expect(course.lessons[0].title).toBe("Intro");
    expect(course.lessons[0].endSeconds).toBe(300);
    const last = course.lessons[course.lessons.length - 1];
    expect(last.endSeconds).toBe(3600);
    // Never fabricate quizzes, placement tests or notes in guide mode.
    expect(course.lessons.every((l) => l.quiz.length === 0)).toBe(true);
    expect(course.placement).toEqual([]);
    for (const lesson of course.lessons) {
      expect(lesson.quiz).toEqual([]);
      expect(lesson.keyTerms).toEqual([]);
      expect(lesson.summary.length).toBeGreaterThan(10);
      expect(lesson.endSeconds).toBeLessThanOrEqual(3600);
      expect(lesson.endSeconds).toBeGreaterThan(lesson.startSeconds);
    }
    expect(course.category).toBe("Python");
  });

  it("groups more than eight chapters into at most eight lessons", () => {
    const chapters = Array.from({ length: 20 }, (_, i) => ({
      startSeconds: i * 120,
      title: `Chapter ${i + 1}`,
    }));
    const course = buildGuideCourse(video({ durationSeconds: 2400, chapters }));
    expect(course.lessons).toHaveLength(8);
    expect(course.lessons[0].title).toContain("more");
    expect(course.lessons[0].keyPoints.length).toBeGreaterThanOrEqual(2);
    expect(course.lessons[0].keyPoints.length).toBeLessThanOrEqual(6);
    const last = course.lessons[course.lessons.length - 1];
    expect(last.endSeconds).toBe(2400);
  });

  it.each([
    [5 * 60, 1],
    [12 * 60, 3],
    [30 * 60, 4],
    [50 * 60, 4],
    [75 * 60, 5],
  ])("splits a %i-second chapterless video into %i time slices", (durationSeconds, count) => {
    const course = buildGuideCourse(video({ durationSeconds, chapters: [] }));
    expect(course.lessons).toHaveLength(count);
    expect(course.lessons[0].startSeconds).toBe(0);
    expect(course.lessons[0].title).toBe(count === 1 ? "Watch the full video" : "Opening & the big picture");
    expect(course.lessons[course.lessons.length - 1].endSeconds).toBe(durationSeconds);
    for (let i = 1; i < course.lessons.length; i++) {
      expect(course.lessons[i].startSeconds).toBe(course.lessons[i - 1].endSeconds);
    }
    expect(course.lessons.every((l) => l.quiz.length === 0)).toBe(true);
    expect(course.placement).toEqual([]);
  });

  it("handles videos reported with zero duration without producing empty lessons", () => {
    const course = buildGuideCourse(video({ durationSeconds: 0 }));
    expect(course.lessons.length).toBeGreaterThanOrEqual(1);
    for (const lesson of course.lessons) {
      expect(lesson.endSeconds).toBeGreaterThan(lesson.startSeconds);
    }
  });
});
