import { cleanupRateLimits, consumeRateLimit, getClientIp, RATE_LIMITS } from "@/lib/auth/rate-limit";
import { firstIssue, guardAuthenticatedMutation, jsonError, jsonOk, readJsonBody } from "@/lib/api";
import { createCourseFromYouTube } from "@/lib/course-generator";
import { YouTubeError } from "@/lib/youtube";
import { courseCreateSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const guard = await guardAuthenticatedMutation(req);
  if (guard.response) return guard.response;
  const user = guard.user;

  try {
    const ip = getClientIp(req);
    const [ipLimit, userLimit] = await Promise.all([
      consumeRateLimit("import-ip", ip, RATE_LIMITS.importIp.limit, RATE_LIMITS.importIp.windowMs),
      consumeRateLimit("import-user", user.id, RATE_LIMITS.importUser.limit, RATE_LIMITS.importUser.windowMs),
    ]);
    if (!ipLimit.allowed || !userLimit.allowed) {
      const retryAfterSeconds = Math.max(ipLimit.retryAfterSeconds, userLimit.retryAfterSeconds);
      return jsonError(
        "You've reached the import limit for now. Please try again later.",
        429,
        "rate_limited",
        { retryAfterSeconds },
      );
    }

    const body = await readJsonBody(req, 4 * 1024);
    if (!body.ok) return body.response;
    const parsed = courseCreateSchema.safeParse(body.data);
    if (!parsed.success) return jsonError(firstIssue(parsed.error), 400, "validation_error");

    const result = await createCourseFromYouTube(user.id, parsed.data.youtubeUrl);
    cleanupRateLimits().catch(() => undefined);

    return jsonOk(
      {
        course: {
          slug: result.slug,
          title: result.title,
          existing: result.existing,
          mode: result.mode,
        },
      },
      result.existing ? 200 : 201,
    );
  } catch (error) {
    if (error instanceof YouTubeError) {
      return jsonError(error.message, error.status, error.code);
    }
    console.error("Course import failed", error);
    return jsonError("We couldn't build that course right now. Please try again.", 500, "server_error");
  }
}
