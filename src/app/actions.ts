"use server";

import { isSupabaseConfigured } from "@/lib/config";
import { readMockDb, writeMockDb } from "@/lib/mock-store";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Public, rate-friendly click tracking: increments a resource click for published videos only. */
export async function trackResourceClick(resourceId: string): Promise<void> {
  if (!resourceId) return;
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      await supabase.rpc("increment_resource_click", { resource_id: resourceId });
      return;
    }
    const db = readMockDb();
    const target = db.resources.find((r) => r.id === resourceId);
    if (!target) return;
    const video = db.videos.find((v) => v.id === target.video_id);
    if (!video?.is_published) return;
    target.click_count = (target.click_count || 0) + 1;
    writeMockDb(db);
  } catch {
    // Analytics are best-effort; never block the visitor's download/open.
  }
}
