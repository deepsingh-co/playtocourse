import { describe, expect, it } from "vitest";
import {
  courseCreateSchema,
  loginSchema,
  noteCreateSchema,
  noteDeleteSchema,
  placementSubmitSchema,
  progressSchema,
  quizSubmitSchema,
  settingsSchema,
  signupSchema,
} from "@/lib/validation";

const UUID = "3f1c2b8e-9a7d-4c6f-8e2a-1b2c3d4e5f60";
const UUID2 = "8a7b6c5d-4e3f-4a2b-9c1d-0e1f2a3b4c5d";

describe("signupSchema", () => {
  it("accepts a valid signup and normalises email + name", () => {
    const result = signupSchema.safeParse({
      name: "  Ada Lovelace  ",
      email: "  ADA@Example.COM ",
      password: "longenough1",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Ada Lovelace");
      expect(result.data.email).toBe("ada@example.com");
    }
  });

  it.each([
    [{ name: "A", email: "a@b.co", password: "longenough1" }, "name too short"],
    [{ name: "Ada", email: "not-an-email", password: "longenough1" }, "bad email"],
    [{ name: "Ada", email: "a@b.co", password: "short1" }, "password too short"],
    [{ name: "Ada", email: "a@b.co", password: "alllettersonly" }, "password needs a number"],
    [{ name: "Ada", email: "a@b.co", password: "1234567890123" }, "password needs a letter"],
    [{ name: "Ada", email: "a@b.co", password: "a1".repeat(40) }, "password too long"],
    [{ name: "Ada <script>", email: "a@b.co", password: "longenough1" }, "unsupported name characters"],
  ])("rejects invalid signup (%s)", (payload) => {
    expect(signupSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects passwords longer than bcrypt's 72-byte limit", () => {
    const longPassword = "é".repeat(40) + "1a"; // 82 bytes
    expect(signupSchema.safeParse({ name: "Ada", email: "a@b.co", password: longPassword }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("lowercases the email and requires a password", () => {
    const ok = loginSchema.safeParse({ email: "Person@Example.com", password: "x" });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.email).toBe("person@example.com");
    expect(loginSchema.safeParse({ email: "person@example.com", password: "" }).success).toBe(false);
  });
});

describe("courseCreateSchema", () => {
  it("accepts supported YouTube URLs and trims whitespace", () => {
    const ok = courseCreateSchema.safeParse({ youtubeUrl: "  https://youtu.be/dQw4w9WgXcQ  " });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.youtubeUrl).toBe("https://youtu.be/dQw4w9WgXcQ");
  });

  it.each([
    "https://vimeo.com/123456",
    "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ",
    "javascript:alert(1)",
    "short",
    `https://youtu.be/dQw4w9WgXcQ?x=${"a".repeat(600)}`,
  ])("rejects %s", (youtubeUrl) => {
    expect(courseCreateSchema.safeParse({ youtubeUrl }).success).toBe(false);
  });
});

describe("note, progress and quiz schemas", () => {
  it("noteCreateSchema trims the body and bounds the timestamp", () => {
    const ok = noteCreateSchema.safeParse({ lessonId: UUID, body: "  remember this  " });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.body).toBe("remember this");
      expect(ok.data.timestampSeconds).toBe(0);
    }
    expect(noteCreateSchema.safeParse({ lessonId: UUID, body: "   " }).success).toBe(false);
    expect(noteCreateSchema.safeParse({ lessonId: UUID, body: "x".repeat(4001) }).success).toBe(false);
    expect(noteCreateSchema.safeParse({ lessonId: UUID, body: "ok", timestampSeconds: -1 }).success).toBe(false);
    expect(noteCreateSchema.safeParse({ lessonId: UUID, body: "ok", timestampSeconds: 90000 }).success).toBe(false);
    expect(noteCreateSchema.safeParse({ lessonId: "not-a-uuid", body: "ok" }).success).toBe(false);
    expect(noteCreateSchema.safeParse({ lessonId: UUID, body: "ok", timestampSeconds: 12.5 }).success).toBe(false);
    expect(noteDeleteSchema.safeParse({ noteId: UUID }).success).toBe(true);
    expect(noteDeleteSchema.safeParse({ noteId: "1; DROP TABLE notes" }).success).toBe(false);
  });

  it("progressSchema requires a uuid and a boolean", () => {
    expect(progressSchema.safeParse({ lessonId: UUID, completed: true }).success).toBe(true);
    expect(progressSchema.safeParse({ lessonId: UUID, completed: "yes" }).success).toBe(false);
    expect(progressSchema.safeParse({ lessonId: "x", completed: false }).success).toBe(false);
  });

  it("quizSubmitSchema bounds the answers list", () => {
    const answers = Array.from({ length: 21 }, (_, i) => ({
      questionId: i % 2 === 0 ? UUID : UUID2,
      selectedIndex: 0,
    }));
    expect(quizSubmitSchema.safeParse({ lessonId: UUID, answers }).success).toBe(false);
    expect(quizSubmitSchema.safeParse({ lessonId: UUID, answers: answers.slice(0, 20) }).success).toBe(true);
    expect(
      quizSubmitSchema.safeParse({ lessonId: UUID, answers: [{ questionId: UUID, selectedIndex: 10 }] }).success,
    ).toBe(false);
    expect(
      quizSubmitSchema.safeParse({ lessonId: UUID, answers: [{ questionId: UUID, selectedIndex: -1 }] }).success,
    ).toBe(false);
  });
});

describe("placementSubmitSchema", () => {
  it("accepts a clean slug with answers", () => {
    const result = placementSubmitSchema.safeParse({
      courseSlug: "python-for-beginners",
      answers: [{ questionId: UUID, selectedIndex: 2 }],
    });
    expect(result.success).toBe(true);
  });

  it.each(["../etc/passwd", "Python-For-Beginners", "has space", "", "a".repeat(121)])(
    "rejects invalid slug %j",
    (courseSlug) => {
      expect(placementSubmitSchema.safeParse({ courseSlug, answers: [] }).success).toBe(false);
    },
  );
});

describe("settingsSchema", () => {
  it("allows only the offered daily paces", () => {
    for (const dailyMinutes of [30, 60, 90, 120]) {
      expect(settingsSchema.safeParse({ name: "Ada Lovelace", dailyMinutes }).success).toBe(true);
    }
    for (const dailyMinutes of [0, 45, 180, -30, 60.5]) {
      expect(settingsSchema.safeParse({ name: "Ada Lovelace", dailyMinutes }).success).toBe(false);
    }
    expect(settingsSchema.safeParse({ name: "A", dailyMinutes: 60 }).success).toBe(false);
    expect(settingsSchema.safeParse({ name: "Ada", dailyMinutes: "60" }).success).toBe(false);
  });
});
