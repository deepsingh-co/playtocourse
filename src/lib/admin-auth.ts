import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getAdminEmail,
  getAdminSecretPath,
  getMockAdminPassword,
  isMockAdminAllowed,
  isSupabaseConfigured,
} from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const MOCK_ADMIN_COOKIE = "ptc_mock_admin";

function mockSecret(): string {
  return `${getMockAdminPassword()}::${getAdminSecretPath()}::ptc-mock-admin-v1`;
}

export function createMockAdminToken(email: string): string {
  const encoded = Buffer.from(email.toLowerCase(), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", mockSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyMockAdminToken(token: string | undefined): string | null {
  if (!token) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac("sha256", mockSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const email = Buffer.from(encoded, "base64url").toString("utf8").toLowerCase();
    return email === getAdminEmail() ? email : null;
  } catch {
    return null;
  }
}

export function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export interface AdminIdentity {
  email: string;
  mode: "supabase" | "mock";
}

export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const email = user?.email?.toLowerCase();
      if (email && email === getAdminEmail()) return { email, mode: "supabase" };
    } catch {
      return null;
    }
    return null;
  }

  if (!isMockAdminAllowed()) return null;

  const cookieStore = await cookies();
  const email = verifyMockAdminToken(cookieStore.get(MOCK_ADMIN_COOKIE)?.value);
  return email ? { email, mode: "mock" } : null;
}

export async function isAdmin(): Promise<boolean> {
  return Boolean(await getAdminIdentity());
}

/** Server-side guard for every protected admin page and mutation. */
export async function requireAdmin(): Promise<AdminIdentity> {
  const identity = await getAdminIdentity();
  if (!identity) {
    redirect(`${getAdminSecretPath()}/login`);
  }
  return identity;
}
