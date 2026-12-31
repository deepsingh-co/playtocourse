import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  getAdminEmail,
  getAdminSecretPath,
  getSupabaseEnv,
  isMockAdminAllowed,
  isSupabaseConfigured,
} from "@/lib/config";

const MOCK_COOKIE = "ptc_mock_admin";
const NOINDEX_HEADER = "noindex, nofollow, noarchive";
const INTERNAL_REWRITE_HEADER = "x-ptc-rw-gate";

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?|pdf|md|zip)$).*)",
  ],
};

/**
 * Edge-safe SHA-256 token proving a request to /studio-admin/* originated from
 * an internal rewrite off ADMIN_SECRET_PATH (never a direct external hit).
 */
async function getInternalRewriteToken(): Promise<string> {
  const material = [
    getAdminSecretPath(),
    getAdminEmail(),
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    process.env.ADMIN_MOCK_PASSWORD ?? "",
    "ptc-rw-v1",
  ].join("::");
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(material));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

type CookieEntry = { name: string; value: string; options?: Record<string, unknown> };

interface MiddlewareAuthCheck {
  state: "authed" | "unauthenticated" | "forbidden" | "mfa_required";
  cookiesToSet: CookieEntry[];
}

async function checkAdminRequest(request: NextRequest): Promise<MiddlewareAuthCheck> {
  if (!isSupabaseConfigured()) {
    if (!isMockAdminAllowed()) return { state: "unauthenticated", cookiesToSet: [] };
    return {
      state: request.cookies.get(MOCK_COOKIE)?.value ? "authed" : "unauthenticated",
      cookiesToSet: [],
    };
  }

  const adminEmail = getAdminEmail();
  const cookiesToSet: CookieEntry[] = [];
  try {
    const { url, anonKey } = getSupabaseEnv();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(list) {
          list.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            cookiesToSet.push({ name, value, options: options as Record<string, unknown> | undefined });
          });
        },
      },
    });
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { state: "unauthenticated", cookiesToSet };

    const email = (user.email ?? "").trim().toLowerCase();
    if (!adminEmail || !email || email !== adminEmail) {
      await supabase.auth.signOut().catch(() => undefined);
      return { state: "forbidden", cookiesToSet };
    }

    try {
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalData?.nextLevel === "aal2" && aalData.currentLevel !== "aal2") {
        return { state: "mfa_required", cookiesToSet };
      }
    } catch {
      // Proceed if MFA endpoint is unavailable.
    }

    return { state: "authed", cookiesToSet };
  } catch {
    return { state: "unauthenticated", cookiesToSet };
  }
}

function withAdminHeaders<T extends NextResponse>(response: T, cookiesToSet: CookieEntry[] = []): T {
  response.headers.set("X-Robots-Tag", NOINDEX_HEADER);
  response.headers.set("Cache-Control", "no-store");
  for (const c of cookiesToSet) {
    response.cookies.set(c.name, c.value, c.options as Parameters<NextResponse["cookies"]["set"]>[2]);
  }
  return response;
}

function rewrite404(request: NextRequest) {
  const response = NextResponse.rewrite(new URL("/not-a-page-404", request.url), { status: 404 });
  response.headers.set("X-Robots-Tag", NOINDEX_HEADER);
  return response;
}

function forbiddenResponse(isApi: boolean, cookiesToSet: CookieEntry[]) {
  if (isApi) {
    return withAdminHeaders(
      NextResponse.json({ ok: false, error: "Forbidden: unauthorized account." }, { status: 403 }),
      cookiesToSet,
    );
  }
  return withAdminHeaders(
    new NextResponse("403 Forbidden — unauthorized account signed out.", {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    }),
    cookiesToSet,
  );
}

async function rewriteToInternalAdmin(request: NextRequest, targetPath: string, cookiesToSet: CookieEntry[] = []) {
  const rewriteUrl = request.nextUrl.clone();
  rewriteUrl.pathname = targetPath;
  rewriteUrl.search = request.nextUrl.search;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set(INTERNAL_REWRITE_HEADER, await getInternalRewriteToken());

  return withAdminHeaders(
    NextResponse.rewrite(rewriteUrl, { request: { headers: requestHeaders } }),
    cookiesToSet,
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const lower = pathname.toLowerCase();

  // 1) Hard-block /admin and /admin/* with HTTP 404 Not Found (no redirect, no hint).
  if (lower === "/admin" || lower.startsWith("/admin/")) {
    return rewrite404(request);
  }

  // 2) Internal route group for admin pages is never directly addressable.
  //    Allow ONLY genuine internal rewrites originating from ADMIN_SECRET_PATH.
  if (lower === "/studio-admin" || lower.startsWith("/studio-admin/")) {
    const providedGate = request.headers.get(INTERNAL_REWRITE_HEADER) ?? "";
    const expectedGate = await getInternalRewriteToken();
    if (!providedGate || !timingSafeHexEqual(providedGate, expectedGate)) {
      return rewrite404(request);
    }
    return withAdminHeaders(NextResponse.next());
  }

  // 3) Admin API routes: always enforce owner whitelist and noindex headers.
  if (lower === "/api/admin" || lower.startsWith("/api/admin/")) {
    const auth = await checkAdminRequest(request);
    if (auth.state === "forbidden") return forbiddenResponse(true, auth.cookiesToSet);
    if (auth.state === "unauthenticated" || auth.state === "mfa_required") {
      return withAdminHeaders(
        NextResponse.json(
          {
            ok: false,
            error: auth.state === "mfa_required" ? "Two-factor verification required." : "Unauthorized.",
          },
          { status: 401 },
        ),
        auth.cookiesToSet,
      );
    }
    return withAdminHeaders(NextResponse.next(), auth.cookiesToSet);
  }

  // 4) Secret admin mount path from env, e.g. /ptc-owner-vault-x9k2
  const adminPath = getAdminSecretPath();
  if (pathname === adminPath || pathname.startsWith(`${adminPath}/`)) {
    const rawSub = pathname.slice(adminPath.length);
    const sub = rawSub.replace(/\/+$/, "");

    if (sub === "/login") {
      return rewriteToInternalAdmin(request, "/studio-admin/login");
    }

    const auth = await checkAdminRequest(request);
    if (auth.state === "forbidden") {
      return forbiddenResponse(false, auth.cookiesToSet);
    }
    if (auth.state === "mfa_required") {
      const mfaUrl = new URL(`${adminPath}/login`, request.url);
      mfaUrl.searchParams.set("mfa", "1");
      mfaUrl.searchParams.set("next", `${adminPath}${sub || "/dashboard"}`);
      return withAdminHeaders(NextResponse.redirect(mfaUrl), auth.cookiesToSet);
    }
    if (auth.state !== "authed") {
      const loginUrlWithNext = new URL(`${adminPath}/login`, request.url);
      loginUrlWithNext.searchParams.set("next", `${adminPath}${sub || "/dashboard"}`);
      return withAdminHeaders(NextResponse.redirect(loginUrlWithNext), auth.cookiesToSet);
    }

    return rewriteToInternalAdmin(request, `/studio-admin${sub || "/dashboard"}`, auth.cookiesToSet);
  }

  // 5) Normalize trailing slashes for public routes.
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const clean = request.nextUrl.clone();
    clean.pathname = pathname.replace(/\/+$/, "") || "/";
    return NextResponse.redirect(clean, 308);
  }

  return NextResponse.next();
}
