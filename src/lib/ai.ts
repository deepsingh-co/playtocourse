import { z } from "zod";
import type { YouTubeVideoData } from "@/lib/youtube";
import { formatTranscript } from "@/lib/youtube";
import { clamp } from "@/lib/utils";

export const CATEGORIES = [
  "Python",
  "Web Development",
  "Data & SQL",
  "AI & ML",
  "Design",
  "Developer Tools",
  "General",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type GeneratedQuizQuestion = {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  timestampSeconds: number;
};

export type GeneratedLesson = {
  module: string;
  title: string;
  startSeconds: number;
  endSeconds: number;
  summary: string;
  keyPoints: string[];
  keyTerms: { term: string; definition: string }[];
  quiz: GeneratedQuizQuestion[];
};

export type GeneratedPlacementQuestion = {
  lessonIndex: number;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type GeneratedCourse = {
  subtitle: string;
  description: string;
  category: Category;
  level: "Beginner" | "Intermediate" | "Advanced";
  lessons: GeneratedLesson[];
  placement: GeneratedPlacementQuestion[];
  mode: "ai" | "guide";
};

const aiQuestionSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()),
  correctIndex: z.number(),
  explanation: z.string().optional().default(""),
  timestampSeconds: z.number().optional().default(0),
});

const aiLessonSchema = z.object({
  module: z.string().optional().default("Lessons"),
  title: z.string(),
  startSeconds: z.number(),
  endSeconds: z.number(),
  summary: z.string(),
  keyPoints: z.array(z.string()).optional().default([]),
  keyTerms: z
    .array(z.object({ term: z.string(), definition: z.string() }))
    .optional()
    .default([]),
  quiz: z.array(aiQuestionSchema).optional().default([]),
});

const aiPlacementSchema = z.object({
  lessonIndex: z.number(),
  prompt: z.string(),
  options: z.array(z.string()),
  correctIndex: z.number(),
  explanation: z.string().optional().default(""),
});

const aiCourseSchema = z.object({
  subtitle: z.string(),
  description: z.string(),
  category: z.string().optional().default("General"),
  level: z.string().optional().default("Beginner"),
  lessons: z.array(aiLessonSchema),
  placement: z.array(aiPlacementSchema).optional().default([]),
});

function cleanText(value: string, max: number): string {
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function normalizeOptions(options: string[]): string[] | null {
  const cleaned = options.map((o) => cleanText(o, 180)).filter(Boolean);
  if (cleaned.length < 2) return null;
  return cleaned.slice(0, 5);
}

export function normalizeCategory(raw: string): Category {
  const value = raw.toLowerCase();
  if (value.includes("python")) return "Python";
  if (value.includes("web") || value.includes("react") || value.includes("javascript") || value.includes("html") || value.includes("css") || value.includes("frontend") || value.includes("front-end")) return "Web Development";
  if (value.includes("sql") || value.includes("data") || value.includes("database")) return "Data & SQL";
  if (value.includes("ai") || value.includes("ml") || value.includes("machine") || value.includes("neural")) return "AI & ML";
  if (value.includes("design") || value.includes("figma") || value.includes("ux") || value.includes("ui")) return "Design";
  if (value.includes("tool") || value.includes("git") || value.includes("devops") || value.includes("career")) return "Developer Tools";
  return "General";
}

export function normalizeLevel(raw: string): GeneratedCourse["level"] {
  const value = raw.toLowerCase();
  if (value.includes("advanced")) return "Advanced";
  if (value.includes("intermediate")) return "Intermediate";
  return "Beginner";
}

/** Validates and repairs model output so malformed content can never reach the DB. */
export function normalizeAiCourse(input: unknown, durationSeconds: number): GeneratedCourse | null {
  const parsed = aiCourseSchema.safeParse(input);
  if (!parsed.success) return null;
  const raw = parsed.data;
  const duration = Math.max(1, Math.floor(durationSeconds) || 1);

  const lessons: GeneratedLesson[] = raw.lessons
    .map((l) => {
      const startSeconds = clamp(Math.floor(l.startSeconds || 0), 0, Math.max(0, duration - 1));
      let endSeconds = clamp(Math.floor(l.endSeconds || 0), startSeconds + 1, duration);
      if (endSeconds <= startSeconds) endSeconds = clamp(startSeconds + 600, startSeconds + 1, duration);
      const quiz: GeneratedQuizQuestion[] = [];
      for (const q of l.quiz) {
        const options = normalizeOptions(q.options);
        const prompt = cleanText(q.prompt, 300);
        const correctIndex = Math.floor(q.correctIndex);
        if (!options || !prompt || correctIndex < 0 || correctIndex >= options.length) continue;
        quiz.push({
          prompt,
          options,
          correctIndex,
          explanation: cleanText(q.explanation ?? "", 400),
          timestampSeconds: clamp(Math.floor(q.timestampSeconds || startSeconds), startSeconds, Math.max(startSeconds, endSeconds - 1)),
        });
      }
      const keyPoints = l.keyPoints
        .map((p) => cleanText(p, 220))
        .filter(Boolean)
        .slice(0, 5);
      const keyTerms = l.keyTerms
        .map((t) => ({ term: cleanText(t.term, 60), definition: cleanText(t.definition, 220) }))
        .filter((t) => t.term && t.definition)
        .slice(0, 4);
      const title = cleanText(l.title, 110);
      const summary = cleanText(l.summary, 420);
      if (!title || !summary) return null;
      return {
        module: cleanText(l.module, 60) || "Lessons",
        title,
        startSeconds,
        endSeconds,
        summary,
        keyPoints: keyPoints.length ? keyPoints : [summary],
        keyTerms,
        quiz: quiz.slice(0, 3),
      } satisfies GeneratedLesson;
    })
    .filter((l): l is GeneratedLesson => l !== null)
    .sort((a, b) => a.startSeconds - b.startSeconds)
    .slice(0, 12);

  if (lessons.length < 2) return null;

  const placement: GeneratedPlacementQuestion[] = [];
  for (const p of raw.placement) {
    const options = normalizeOptions(p.options);
    const prompt = cleanText(p.prompt, 300);
    const correctIndex = Math.floor(p.correctIndex);
    const lessonIndex = Math.floor(p.lessonIndex);
    if (!options || !prompt || correctIndex < 0 || correctIndex >= options.length) continue;
    if (lessonIndex < 0 || lessonIndex >= lessons.length) continue;
    if (placement.some((x) => x.lessonIndex === lessonIndex)) continue;
    placement.push({
      lessonIndex,
      prompt,
      options,
      correctIndex,
      explanation: cleanText(p.explanation ?? "", 400),
    });
  }

  return {
    subtitle: cleanText(raw.subtitle, 160) || "A focused course built from a YouTube video.",
    description: cleanText(raw.description, 700),
    category: normalizeCategory(raw.category),
    level: normalizeLevel(raw.level),
    lessons,
    placement: placement.slice(0, 6),
    mode: "ai",
  };
}

const SYSTEM_PROMPT = `You are an instructional designer who turns long YouTube videos into short, finishable courses. You write crisp study notes and fair comprehension checks. You only teach what is actually in the transcript. You always reply with a single JSON object and no markdown.`;

function buildUserPrompt(video: YouTubeVideoData): string {
  const transcript = formatTranscript(video.transcript ?? [], 46_000);
  const chapters =
    video.chapters.length > 0
      ? video.chapters.map((c) => `${c.startSeconds}s ${c.title}`).join("\n")
      : "(none provided)";
  const description = (video.description || "").replace(/\s+/g, " ").trim().slice(0, 1200);

  return `Create a course from this YouTube video.

VIDEO
Title: ${video.title}
Channel: ${video.channelTitle}
Duration: ${video.durationSeconds} seconds

DESCRIPTION (excerpt)
${description || "(none)"}

CREATOR CHAPTERS
${chapters}

TRANSCRIPT (timestamped, may be slightly noisy auto-captions)
${transcript}

Return JSON with EXACTLY this shape:
{
  "subtitle": "one short sentence (max 16 words)",
  "description": "2-3 sentences describing what the learner will be able to do",
  "category": "one of: Python, Web Development, Data & SQL, AI & ML, Design, Developer Tools, General",
  "level": "Beginner | Intermediate | Advanced",
  "lessons": [
    {
      "module": "short module title",
      "title": "lesson title",
      "startSeconds": 0,
      "endSeconds": 600,
      "summary": "1-2 sentences, plain English",
      "keyPoints": ["3-4 crisp takeaways"],
      "keyTerms": [{"term": "term", "definition": "short definition"}],
      "quiz": [
        {
          "prompt": "question",
          "options": ["A", "B", "C", "D"],
          "correctIndex": 0,
          "explanation": "why the answer is right",
          "timestampSeconds": 123
        }
      ]
    }
  ],
  "placement": [
    {
      "lessonIndex": 0,
      "prompt": "question that tests whether the learner already knows this lesson",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "short explanation"
    }
  ]
}

RULES
- Produce 4 to 8 lessons unless the video is under 20 minutes (then 3 to 5). Every lesson must be at least 3 minutes long. Together they should cover the whole video in order without overlapping.
- Use integer seconds. Boundaries must fall at natural topic shifts shown in the transcript/chapters, strictly inside 0..${video.durationSeconds}.
- Group lessons into 2-4 modules by giving consecutive lessons the same "module" name.
- keyPoints: 3-4 items, each a complete, useful takeaway — never "the video explains...".
- keyTerms: 0-3 items.
- quiz: exactly 2 questions per lesson. Each has 4 options with exactly one correct answer. Test understanding, not trivia or wording recall. Distractors must be plausible. explanation is 1-2 sentences. timestampSeconds must be the moment in the lesson where the answer is explained.
- placement: 3 to 5 questions, each mapped to a different lesson via 0-based lessonIndex. They should test whether an experienced learner can skip that lesson. Do not copy lesson quiz questions.
- Never invent facts, APIs, or claims that are not supported by the transcript.
- Plain text only; no markdown formatting in any string.`;
}

function stripJsonFence(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1] : trimmed;
}

async function callChatCompletions(
  baseUrl: string,
  apiKey: string,
  model: string,
  messages: { role: "system" | "user"; content: string }[],
  useJsonMode: boolean,
): Promise<Response> {
  const body: Record<string, unknown> = {
    model,
    messages,
    temperature: 0.2,
    max_tokens: 7000,
  };
  if (useJsonMode) body.response_format = { type: "json_object" };

  return fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90_000),
    cache: "no-store",
  });
}

/**
 * Authors lessons, notes and quizzes from a transcript using any
 * OpenAI-compatible chat completion API. Returns null when no API key is
 * configured or when the model output cannot be validated.
 */
export async function authorCourseWithAI(video: YouTubeVideoData): Promise<GeneratedCourse | null> {
  const apiKey = process.env.AI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!video.transcript || video.transcript.length < 20) return null;
  if (video.durationSeconds < 120) return null;

  const baseUrl = (process.env.AI_BASE_URL?.trim() || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.AI_MODEL?.trim() || "gpt-4o-mini";
  const messages: { role: "system" | "user"; content: string }[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildUserPrompt(video) },
  ];

  try {
    let res = await callChatCompletions(baseUrl, apiKey, model, messages, true);
    if (!res.ok && (res.status === 400 || res.status === 422)) {
      // Some compatible providers reject response_format; retry once without it.
      res = await callChatCompletions(baseUrl, apiKey, model, messages, false);
    }
    if (!res.ok) {
      console.error(`AI authoring request failed with status ${res.status}`);
      return null;
    }
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content;
    if (!content) return null;
    const raw = JSON.parse(stripJsonFence(content));
    return normalizeAiCourse(raw, video.durationSeconds);
  } catch (error) {
    console.error("AI authoring failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

const GENERIC_PARTS = [
  "Opening & the big picture",
  "Core ideas, part one",
  "Core ideas, part two",
  "Going deeper",
  "Putting it all together",
  "Wrap-up & next steps",
];

function splitEvenly<T>(items: T[], groups: number): T[][] {
  const out: T[][] = Array.from({ length: groups }, () => []);
  const per = items.length / groups;
  items.forEach((item, i) => {
    const bucket = Math.min(groups - 1, Math.floor(i / per));
    out[bucket].push(item);
  });
  return out.filter((g) => g.length > 0);
}

/**
 * Deterministic fallback used when no AI key is configured. It builds an
 * honest "guide mode" course from the creator's public chapters (or evenly
 * spaced parts) without inventing notes or quiz questions.
 */
export function buildGuideCourse(video: YouTubeVideoData): GeneratedCourse {
  const duration = Math.max(video.durationSeconds, 60);
  const lessons: GeneratedLesson[] = [];

  if (video.chapters.length >= 3) {
    const targetGroups = Math.min(8, video.chapters.length);
    const groups = splitEvenly(video.chapters, targetGroups);
    groups.forEach((group, index) => {
      const next = groups[index + 1]?.[0]?.startSeconds ?? duration;
      const startSeconds = group[0].startSeconds;
      const endSeconds = Math.max(startSeconds + 30, next);
      const topics = group.map((c) => c.title);
      const title =
        topics.length === 1 ? topics[0] : `${topics[0]} + ${topics.length - 1} more`;
      lessons.push({
        module: "Chapter-by-chapter guide",
        title: title.slice(0, 110),
        startSeconds,
        endSeconds: Math.min(endSeconds, duration),
        summary: `Covers: ${topics.join(" · ")}`.slice(0, 420),
        keyPoints: topics.slice(0, 6),
        keyTerms: [],
        quiz: [],
      });
    });
  } else {
    const parts = duration < 8 * 60 ? 1 : duration < 20 * 60 ? 3 : duration < 60 * 60 ? 4 : 5;
    const seg = Math.ceil(duration / parts);
    for (let i = 0; i < parts; i++) {
      const startSeconds = i * seg;
      const endSeconds = Math.min(duration, startSeconds + seg);
      if (endSeconds <= startSeconds) continue;
      lessons.push({
        module: "Guided walkthrough",
        title: parts === 1 ? "Watch the full video" : GENERIC_PARTS[Math.min(i, GENERIC_PARTS.length - 1)],
        startSeconds,
        endSeconds,
        summary:
          "This segment is split by time because the video has no public chapter markers. Watch it in one sitting and capture your own notes.",
        keyPoints: [
          "Pause at anything you want to remember and add a timestamped note.",
          "When you finish, explain the segment's main idea in one sentence.",
        ],
        keyTerms: [],
        quiz: [],
      });
    }
  }

  return {
    subtitle: `A guided watch-through of ${video.channelTitle}'s video.`,
    description:
      "This course was split into focused lessons from the video's public chapters. AI-written study notes and quizzes are disabled on this server, so bring your own notes as you watch.",
    category: guessCategory(video.title),
    level: "Beginner",
    lessons,
    placement: [],
    mode: "guide",
  };
}

export function guessCategory(title: string): Category {
  return normalizeCategory(title);
}
