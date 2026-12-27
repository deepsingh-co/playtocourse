import { guardAuthenticatedMutation, jsonError, jsonOk } from "@/lib/api";
import { endSession } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const guard = await guardAuthenticatedMutation(req);
  if (guard.response) return guard.response;

  try {
    await endSession();
    return jsonOk({ ok: true });
  } catch (error) {
    console.error("Logout failed", error);
    return jsonError("We couldn't sign you out. Please try again.", 500, "server_error");
  }
}
