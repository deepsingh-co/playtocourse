import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseEnv, getSupabaseServiceRoleKey } from "@/lib/config";
import type { Database } from "@/lib/supabase/database.types";

export async function createSupabaseServerClient() {
  const { url, anonKey } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component — session refresh is handled by middleware.
        }
      },
    },
  });
}

/**
 * Server-only privileged client (used solely for server-initiated public YouTube
 * RSS sync persistence when SUPABASE_SERVICE_ROLE_KEY is configured).
 */
export function createSupabaseServiceClient() {
  const serviceKey = getSupabaseServiceRoleKey();
  if (!serviceKey) return null;
  const { url } = getSupabaseEnv();
  return createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
