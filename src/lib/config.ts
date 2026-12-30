export const SITE_NAME = "Play To Course";
export const SITE_BRAND_LINE = "Creator Blogs & Dynamic Skills Hub";
export const SITE_TAGLINE = "Turn creator videos into practical guides and ready-to-use skills.";
export const SITE_DESCRIPTION =
  "Play To Course turns Instagram and YouTube creator videos into in-depth blog guides, prompts, PDFs, links and downloadable skills you can use right away. Browse creators, read the guide and grab every resource in one place.";
export const DEFAULT_SITE_URL = "https://playtocourse.app";
export const DEFAULT_ADMIN_SECRET_PATH = "/studio-ptc-9x4k";
export const DEFAULT_ADMIN_EMAIL = "admin@playtocourse.app";
export const DEFAULT_MOCK_PASSWORD = "PlayToCourse#2027";

/** Default channel step pills (customisable per channel in the admin console). */
export const DEFAULT_STEP1_LABEL = "STEP 1: BLOG";
export const DEFAULT_STEP2_LABEL = "STEP 2: RESOURCES";

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).trim();
  return raw.replace(/\/+$/, "") || DEFAULT_SITE_URL;
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && key && /^https?:\/\//i.test(url));
}

export function getSupabaseEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) {
    throw new Error("Supabase environment variables are not configured.");
  }
  return { url, anonKey };
}

/** Secret admin mount path, e.g. /studio-ptc-9x4k (normalised: leading slash, no trailing slash). */
export function getAdminSecretPath(): string {
  const raw = (process.env.ADMIN_SECRET_PATH || DEFAULT_ADMIN_SECRET_PATH).trim();
  const cleaned = raw.replace(/^\/+|\/+$/g, "");
  if (!cleaned) return DEFAULT_ADMIN_SECRET_PATH;
  return `/${cleaned}`;
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
}

export function getMockAdminPassword(): string {
  return (process.env.ADMIN_MOCK_PASSWORD || DEFAULT_MOCK_PASSWORD).trim();
}

/**
 * The file-backed preview admin (demo credentials, no Supabase) is for local
 * development only. Deployed builds (VERCEL=1) keep the admin locked until
 * Supabase auth env vars are configured, unless ADMIN_ALLOW_MOCK=1 is set on a
 * private staging deployment.
 */
export function isMockAdminAllowed(): boolean {
  if (process.env.ADMIN_ALLOW_MOCK?.trim() === "1") return true;
  return !process.env.VERCEL;
}

/** True when the contact form should persist messages into Supabase. */
export function usesSupabaseData(): boolean {
  return isSupabaseConfigured();
}
