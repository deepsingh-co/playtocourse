import { rawClient } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    await rawClient.execute("SELECT 1");
    return Response.json(
      {
        status: "ok",
        service: "playtocourse",
        database: "up",
        latencyMs: Date.now() - startedAt,
        time: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      {
        status: "degraded",
        service: "playtocourse",
        database: "down",
        time: new Date().toISOString(),
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
