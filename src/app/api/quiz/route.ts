import { randomUUID } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { quizAttempts, quizQuestions } from "@/lib/db/schema";
import { getAccessibleLesson } from "@/lib/access";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { firstIssue, guardAuthenticatedMutation, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { quizSubmitSchema } from "@/lib/validation";

export const runtime = "nodejs";

/**
 * Grades a lesson quiz. Correct answers never leave the server until the
 * attempt is submitted, so the answer key cannot be scraped from the page.
 */
export async function POST(req: Request) {
  const guard = await guardAuthenticatedMutation(req);
  if (guard.response) return guard.response;
  const user = guard.user;

  try {
    const limit = await consumeRateLimit("quiz", user.id, RATE_LIMITS.quiz.limit, RATE_LIMITS.quiz.windowMs);
    if (!limit.allowed) return jsonError("You're going through quizzes very quickly. Please wait a moment.", 429, "rate_limited");

    const body = await readJsonBody(req, 16 * 1024);
    if (!body.ok) return body.response;
    const parsed = quizSubmitSchema.safeParse(body.data);
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400, "validation_error");

    const { lessonId, answers } = parsed.data;
    const access = await getAccessibleLesson(lessonId, user.id);
    if (!access) return jsonError("That lesson isn't available to your account.", 404, "not_found");

    const questions = await db
      .select()
      .from(quizQuestions)
      .where(
        and(
          eq(quizQuestions.courseId, access.course.id),
          eq(quizQuestions.lessonId, lessonId),
          eq(quizQuestions.kind, "lesson"),
        ),
      )
      .orderBy(asc(quizQuestions.position));

    if (!questions.length) {
      return jsonError("This lesson doesn't have a quiz.", 400, "no_quiz");
    }

    const answerMap = new Map<string, number>();
    for (const answer of answers) answerMap.set(answer.questionId, answer.selectedIndex);

    let score = 0;
    const results = questions.map((question) => {
      const raw = answerMap.get(question.id);
      const selectedIndex =
        typeof raw === "number" && raw >= 0 && raw < question.options.length ? raw : -1;
      const isCorrect = selectedIndex === question.correctIndex;
      if (isCorrect) score += 1;
      return {
        questionId: question.id,
        selectedIndex,
        correctIndex: question.correctIndex,
        isCorrect,
        explanation: question.explanation,
        timestampSeconds: question.timestampSeconds,
      };
    });

    const now = new Date().toISOString();
    await db.insert(quizAttempts).values({
      id: randomUUID(),
      userId: user.id,
      courseId: access.course.id,
      lessonId,
      score,
      total: questions.length,
      createdAt: now,
    });

    return jsonOk({
      score,
      total: questions.length,
      passed: score / questions.length >= 0.5,
      results,
    });
  } catch (error) {
    console.error("Quiz submit failed", error);
    return jsonError("We couldn't check your answers. Please try again.", 500, "server_error");
  }
}
