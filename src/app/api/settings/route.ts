import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { consumeRateLimit, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { firstIssue, guardAuthenticatedMutation, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { settingsSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  const guard = await guardAuthenticatedMutation(req);
  if (guard.response) return guard.response;
  const user = guard.user;

  try {
    const limit = await consumeRateLimit("settings", user.id, RATE_LIMITS.settings.limit, RATE_LIMITS.settings.windowMs);
    if (!limit.allowed) return jsonError("Too many updates. Please wait a moment.", 429, "rate_limited");

    const body = await readJsonBody(req, 4 * 1024);
    if (!body.ok) return body.response;
    const parsed = settingsSchema.safeParse(body.data);
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400, "validation_error");

    const { name, dailyMinutes } = parsed.data;
    await db
      .update(users)
      .set({ name, dailyMinutes, updatedAt: new Date().toISOString() })
      .where(eq(users.id, user.id));

    return jsonOk({ ok: true, user: { name, dailyMinutes } });
  } catch (error) {
    console.error("Settings update failed", error);
    return jsonError("We couldn't save your settings. Please try again.", 500, "server_error");
  }
}
