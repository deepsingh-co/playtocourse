import { z } from "zod";
import { parseYouTubeUrl } from "@/lib/youtube";

const emailSchema = z
  .string()
  .trim()
  .max(254, "Email is too long.")
  .transform((v) => v.toLowerCase())
  .pipe(z.email("Enter a valid email address."));

const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(128, "Password is too long.")
  .refine((v) => new TextEncoder().encode(v).length <= 72, "Password is too long.")
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), "Include at least one letter and one number.");

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(60, "Name must be 60 characters or fewer.")
    .regex(/^[\p{L}\p{M}' .-]+$/u, "Name contains unsupported characters."),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(128, "Password is too long."),
});

export const courseCreateSchema = z.object({
  youtubeUrl: z
    .string()
    .trim()
    .min(8, "Paste a YouTube link.")
    .max(500, "That link is too long.")
    .refine((v) => parseYouTubeUrl(v) !== null, "That doesn't look like a YouTube video link."),
});

export const noteCreateSchema = z.object({
  lessonId: z.uuid("Invalid lesson."),
  body: z.string().trim().min(1, "Write a note first.").max(4000, "Notes are limited to 4,000 characters."),
  timestampSeconds: z.number().int().min(0).max(86400).optional().default(0),
});

export const noteDeleteSchema = z.object({
  noteId: z.uuid("Invalid note."),
});

export const progressSchema = z.object({
  lessonId: z.uuid("Invalid lesson."),
  completed: z.boolean(),
});

export const quizSubmitSchema = z.object({
  lessonId: z.uuid("Invalid lesson."),
  answers: z
    .array(
      z.object({
        questionId: z.uuid("Invalid question."),
        selectedIndex: z.number().int().min(0).max(9),
      }),
    )
    .max(20, "Too many answers."),
});

export const placementSubmitSchema = z.object({
  courseSlug: z
    .string()
    .trim()
    .min(1, "Invalid course.")
    .max(120, "Invalid course.")
    .regex(/^[a-z0-9-]+$/, "Invalid course."),
  answers: z
    .array(
      z.object({
        questionId: z.uuid("Invalid question."),
        selectedIndex: z.number().int().min(0).max(9),
      }),
    )
    .max(30, "Too many answers."),
});

export const settingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(60, "Name must be 60 characters or fewer.")
    .regex(/^[\p{L}\p{M}' .-]+$/u, "Name contains unsupported characters."),
  dailyMinutes: z.union([z.literal(30), z.literal(60), z.literal(90), z.literal(120)]),
});

export const DAY_OPTIONS = [30, 60, 90, 120] as const;
