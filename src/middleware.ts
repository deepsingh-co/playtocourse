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

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml|woff2?|pdf|md)$).*)",
  ],
};

async function isAuthedAdminRequest(request: NextRequest): Promise<{
  authed: boolean;
  cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[];
}> {
  if (!isSupabaseConfigured()) {
    if (!isMockAdminAllowed()) return { authed: false, cookiesToSet: [] };
    return { authed: Boolean(request.cookies.get(MOCK_COOKIE)?.value), cookiesToSet: [] };
  }

  const cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[] = [];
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
    const authed = Boolean(user?.email && user.email.toLowerCase() === getAdminEmail());
    return { authed, cookiesToSet };
  } catch {
    return { authed: false, cookiesToSet: [] };
  }
}

function withCookies<T extends NextResponse>(response: T, cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]): T {
  for (const c of cookiesToSet) {
    response.cookies.set(c.name, c.value, c.options as Parameters<NextResponse["cookies"]["set"]>[2]);
  }
  return response;
}

function rewrite404(request: NextRequest) {
  return NextResponse.rewrite(new URL("/not-a-page-404", request.url));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const lower = pathname.toLowerCase();

  // 1) The tempting /admin path must always be a standard 404 — no redirect, no hint.
  if (lower === "/admin" || lower.startsWith("/admin/")) {
    return rewrite404(request);
  }

  // 2) Internal route group for admin pages is never addressable directly.
  if (lower === "/studio-admin" || lower.startsWith("/studio-admin/")) {
    return rewrite404(request);
  }

  // 3) Secret admin mount path from env, e.g. /studio-ptc-9x4k
  const adminPath = getAdminSecretPath();
  if (pathname === adminPath || pathname.startsWith(`${adminPath}/`)) {
    const rawSub = pathname.slice(adminPath.length); // "", "/login", "/dashboard", ...
    const sub = rawSub.replace(/\/+$/, "");

    if (sub === "/login") {
      const rewriteUrl = request.nextUrl.clone();
      rewriteUrl.pathname = "/studio-admin/login";
      rewriteUrl.search = request.nextUrl.search;
      return NextResponse.rewrite(rewriteUrl);
    }

    const { authed, cookiesToSet } = await isAuthedAdminRequest(request);
    if (!authed) {
      // Preserve where the admin wanted to go (never the internal prefix).
      const loginUrlWithNext = new URL(`${adminPath}/login`, request.url);
      loginUrlWithNext.searchParams.set("next", `${adminPath}${sub || "/dashboard"}`);
      return withCookies(NextResponse.redirect(loginUrlWithNext), cookiesToSet);
    }

    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = `/studio-admin${sub || "/dashboard"}`;
    return withCookies(NextResponse.rewrite(rewriteUrl), cookiesToSet);
  }

  // 4) Normalise trailing slashes for every other route (e.g. /channel/x/ → /channel/x).
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const clean = request.nextUrl.clone();
    clean.pathname = pathname.replace(/\/+$/, "") || "/";
    return NextResponse.redirect(clean, 308);
  }

  return NextResponse.next();
}
