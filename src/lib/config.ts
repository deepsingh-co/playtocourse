export const SITE_NAME = "Play To Course";
export const SITE_BRAND_LINE = "Creator Scripts & Dynamic Skills Hub";
export const SITE_TAGLINE = "Turn creator videos into executable skills.";
export const SITE_DESCRIPTION =
  "Play To Course turns creator videos into scripts, prompts, docs, PDFs and downloadable skills you can use right away. Browse Instagram and YouTube channels, open a video and grab every resource.";
export const DEFAULT_SITE_URL = "https://playtocourse.link.app";
export const DEFAULT_ADMIN_SECRET_PATH = "/ptc-owner-vault-x9k2";
export const DEFAULT_ADMIN_EMAIL = "admin@playtocourse.studio";
export const DEFAULT_MOCK_PASSWORD = "PlayToCourse#2027";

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

export function getSupabaseServiceRoleKey(): string {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
}

/** Secret admin mount path, e.g. /ptc-owner-vault-x9k2 (leading slash, no trailing slash). */
export function getAdminSecretPath(): string {
  const raw = (process.env.ADMIN_SECRET_PATH || DEFAULT_ADMIN_SECRET_PATH).trim();
  const cleaned = raw.replace(/^\/+|\/+$/g, "");
  if (!cleaned) return DEFAULT_ADMIN_SECRET_PATH;
  return `/${cleaned}`;
}

/**
 * Returns the single whitelisted owner email (lowercased).
 * In Supabase mode, fails CLOSED (returns "") if ADMIN_EMAIL is missing from env.
 * In local non-Supabase preview mode, falls back to DEFAULT_ADMIN_EMAIL.
 */
export function getAdminEmail(): string {
  const configured = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (configured) return configured;
  if (isSupabaseConfigured()) return "";
  return DEFAULT_ADMIN_EMAIL.toLowerCase();
}

export function getMockAdminPassword(): string {
  return (process.env.ADMIN_MOCK_PASSWORD || DEFAULT_MOCK_PASSWORD).trim();
}

/**
 * The file-backed preview admin (no Supabase) is for local development only.
 * Deployed builds (VERCEL=1) keep admin locked until Supabase auth env vars
 * and ADMIN_EMAIL are configured, unless ADMIN_ALLOW_MOCK=1 is explicitly set.
 */
export function isMockAdminAllowed(): boolean {
  if (process.env.ADMIN_ALLOW_MOCK?.trim() === "1") return true;
  return !process.env.VERCEL;
}

export function getExtractorEnv(): {
  extractorApiUrl: string;
  extractorApiKey: string;
  cobaltApiUrl: string;
  cobaltApiKey: string;
  rapidApiKey: string;
  rapidApiHost: string;
  ytDlpPath: string;
  signingSecret: string;
} {
  return {
    extractorApiUrl: (process.env.EXTRACTOR_API_URL || "").trim().replace(/\/+$/, ""),
    extractorApiKey: (process.env.EXTRACTOR_API_KEY || "").trim(),
    cobaltApiUrl: (process.env.COBALT_API_URL || "").trim().replace(/\/+$/, ""),
    cobaltApiKey: (process.env.COBALT_API_KEY || "").trim(),
    rapidApiKey: (process.env.RAPIDAPI_KEY || "").trim(),
    rapidApiHost: (process.env.RAPIDAPI_HOST || "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, ""),
    ytDlpPath: (process.env.YTDLP_PATH || "yt-dlp").trim() || "yt-dlp",
    signingSecret: (
      process.env.DOWNLOADER_SIGNING_SECRET ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.ADMIN_SECRET_PATH ||
      "ptc-downloader-local-v1"
    ).trim(),
  };
}
