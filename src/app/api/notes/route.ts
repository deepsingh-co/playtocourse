import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { notes } from "@/lib/db/schema";
import { getAccessibleLesson } from "@/lib/access";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { firstIssue, guardAuthenticatedMutation, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { noteCreateSchema, noteDeleteSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const guard = await guardAuthenticatedMutation(req);
  if (guard.response) return guard.response;
  const user = guard.user;

  try {
    const limit = await consumeRateLimit("notes", user.id, RATE_LIMITS.notes.limit, RATE_LIMITS.notes.windowMs);
    if (!limit.allowed) return jsonError("You're adding notes very quickly. Please wait a moment.", 429, "rate_limited");

    const body = await readJsonBody(req, 8 * 1024);
    if (!body.ok) return body.response;
    const parsed = noteCreateSchema.safeParse(body.data);
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400, "validation_error");

    const { lessonId, body: text, timestampSeconds } = parsed.data;
    const access = await getAccessibleLesson(lessonId, user.id);
    if (!access) return jsonError("That lesson isn't available to your account.", 404, "not_found");

    const now = new Date().toISOString();
    const note = {
      id: randomUUID(),
      userId: user.id,
      courseId: access.course.id,
      lessonId,
      body: text,
      timestampSeconds,
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(notes).values(note);

    return jsonOk(
      { note: { id: note.id, lessonId, body: text, timestampSeconds, createdAt: now } },
      201,
    );
  } catch (error) {
    console.error("Create note failed", error);
    return jsonError("We couldn't save that note. Please try again.", 500, "server_error");
  }
}

export async function DELETE(req: Request) {
  const guard = await guardAuthenticatedMutation(req);
  if (guard.response) return guard.response;
  const user = guard.user;

  try {
    const limit = await consumeRateLimit("notes", user.id, RATE_LIMITS.notes.limit, RATE_LIMITS.notes.windowMs);
    if (!limit.allowed) return jsonError("Too many requests. Please wait a moment.", 429, "rate_limited");

    const body = await readJsonBody(req, 2 * 1024);
    if (!body.ok) return body.response;
    const parsed = noteDeleteSchema.safeParse(body.data);
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400, "validation_error");

    // Ownership check is part of the DELETE itself, so another user's note can never be removed.
    const existing = await db
      .select({ id: notes.id })
      .from(notes)
      .where(and(eq(notes.id, parsed.data.noteId), eq(notes.userId, user.id)))
      .limit(1);
    if (!existing.length) return jsonError("That note doesn't exist.", 404, "not_found");

    await db.delete(notes).where(and(eq(notes.id, parsed.data.noteId), eq(notes.userId, user.id)));
    return jsonOk({ ok: true });
  } catch (error) {
    console.error("Delete note failed", error);
    return jsonError("We couldn't delete that note. Please try again.", 500, "server_error");
  }
}
