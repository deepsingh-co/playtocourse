import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import {
  getAdminEmail,
  getAdminSecretPath,
  getMockAdminPassword,
  isMockAdminAllowed,
  isSupabaseConfigured,
} from "@/lib/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const MOCK_ADMIN_COOKIE = "ptc_mock_admin";
export const NOINDEX_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Cache-Control": "no-store",
} as const;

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
    const adminEmail = getAdminEmail();
    return adminEmail && email === adminEmail ? email : null;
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
  aal: "aal1" | "aal2";
}

export type AdminAuthCheck =
  | { status: "ok"; identity: AdminIdentity }
  | { status: "unauthenticated" }
  | { status: "forbidden"; reason: string }
  | { status: "mfa_required"; email: string };

export async function checkAdminAuth(): Promise<AdminAuthCheck> {
  const adminEmail = getAdminEmail();

  if (isSupabaseConfigured()) {
    if (!adminEmail) {
      return { status: "forbidden", reason: "ADMIN_EMAIL is not configured on the server." };
    }
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return { status: "unauthenticated" };

      const email = (user.email ?? "").trim().toLowerCase();
      if (!email || email !== adminEmail) {
        await supabase.auth.signOut().catch(() => undefined);
        return { status: "forbidden", reason: "Forbidden: this account is not authorized as admin." };
      }

      // Check optional TOTP 2FA assurance level (if the owner has enrolled an authenticator app).
      let aalLevel: "aal1" | "aal2" = "aal1";
      try {
        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aalData?.currentLevel === "aal2") aalLevel = "aal2";
        if (aalData?.nextLevel === "aal2" && aalData.currentLevel !== "aal2") {
          return { status: "mfa_required", email };
        }
      } catch {
        // If MFA API is unavailable, continue with session + whitelist check.
      }

      // Database-side allow-list check (RLS allows reading only one's own row).
      const allowRes = await supabase
        .from("admin_users")
        .select("email")
        .eq("email", email)
        .maybeSingle();
      if (allowRes.error || !allowRes.data) {
        await supabase.auth.signOut().catch(() => undefined);
        return {
          status: "forbidden",
          reason: "Forbidden: email is missing from public.admin_users.",
        };
      }

      return { status: "ok", identity: { email, mode: "supabase", aal: aalLevel } };
    } catch {
      return { status: "unauthenticated" };
    }
  }

  if (!isMockAdminAllowed()) return { status: "unauthenticated" };

  const cookieStore = await cookies();
  const email = verifyMockAdminToken(cookieStore.get(MOCK_ADMIN_COOKIE)?.value);
  return email ? { status: "ok", identity: { email, mode: "mock", aal: "aal1" } } : { status: "unauthenticated" };
}

export async function getAdminIdentity(): Promise<AdminIdentity | null> {
  const check = await checkAdminAuth();
  return check.status === "ok" ? check.identity : null;
}

export async function isAdmin(): Promise<boolean> {
  return Boolean(await getAdminIdentity());
}

/** Server-side guard for every protected admin page and Server Action. */
export async function requireAdmin(): Promise<AdminIdentity> {
  const adminPath = getAdminSecretPath();
  const check = await checkAdminAuth();
  if (check.status === "ok") return check.identity;
  if (check.status === "mfa_required") {
    redirect(`${adminPath}/login?mfa=1`);
  }
  if (check.status === "forbidden") {
    redirect(`${adminPath}/login?error=forbidden`);
  }
  redirect(`${adminPath}/login`);
}

/** Server-side guard for `/api/admin/*` route handlers. Returns 401/403 JSON responses directly. */
export async function requireAdminApi(): Promise<
  { ok: true; identity: AdminIdentity } | { ok: false; response: NextResponse }
> {
  const check = await checkAdminAuth();
  if (check.status === "ok") return { ok: true, identity: check.identity };
  if (check.status === "forbidden") {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: check.reason },
        { status: 403, headers: NOINDEX_HEADERS },
      ),
    };
  }
  if (check.status === "mfa_required") {
    return {
      ok: false,
      response: NextResponse.json(
        { ok: false, error: "Two-factor verification required." },
        { status: 401, headers: NOINDEX_HEADERS },
      ),
    };
  }
  return {
    ok: false,
    response: NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401, headers: NOINDEX_HEADERS },
    ),
  };
}
