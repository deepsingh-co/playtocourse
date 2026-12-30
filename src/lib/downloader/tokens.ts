import crypto from "node:crypto";
import { DEFAULT_ADMIN_SECRET_PATH } from "@/lib/config";
import type { DownloadTokenPayload, FileTokenPayload, MergeTokenPayload } from "@/lib/downloader/types";

/** Signed download links stay valid for 30 minutes (long enough to click, short enough to limit reuse). */
export const DOWNLOAD_TOKEN_TTL_SECONDS = 30 * 60;

const TOKEN_DOMAIN = "ptc-downloader-token-v1";

function signingKey(): string {
  const explicit = process.env.DOWNLOADER_SECRET?.trim();
  if (explicit) return explicit;
  // Deterministic fallback so tokens survive across serverless instances even
  // when DOWNLOADER_SECRET is not set. Set DOWNLOADER_SECRET in production.
  const adminPath = process.env.ADMIN_SECRET_PATH?.trim() || DEFAULT_ADMIN_SECRET_PATH;
  return crypto.createHash("sha256").update(`${TOKEN_DOMAIN}::${adminPath}`).digest("hex");
}

function sign(encoded: string): string {
  return crypto.createHmac("sha256", signingKey()).update(`${TOKEN_DOMAIN}.${encoded}`).digest("base64url");
}

export function signToken(payload: DownloadTokenPayload, ttlSeconds = DOWNLOAD_TOKEN_TTL_SECONDS): string {
  const withExpiry = { ...payload, e: payload.e || Math.floor(Date.now() / 1000) + ttlSeconds };
  const encoded = Buffer.from(JSON.stringify(withExpiry), "utf8").toString("base64url");
  return `${encoded}.${sign(encoded)}`;
}

export function verifyToken(token: string | null | undefined): DownloadTokenPayload | null {
  if (!token || typeof token !== "string" || token.length > 6000) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0 || dot >= token.length - 1) return null;
  const encoded = token.slice(0, dot);
  const provided = token.slice(dot + 1);
  const expected = sign(encoded);
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const payload = parsed as Partial<DownloadTokenPayload> & { e?: number };
  if (typeof payload.e !== "number" || payload.e < Math.floor(Date.now() / 1000) - 5) return null;
  if (typeof payload.n !== "string" || !payload.n) return null;

  if (payload.k === "f" || payload.k === "t") {
    if (typeof payload.u !== "string") return null;
    const out: FileTokenPayload = {
      k: payload.k,
      u: payload.u,
      n: payload.n,
      e: payload.e,
      h: payload.h === "yt" || payload.h === "ig" ? payload.h : undefined,
    };
    return out;
  }
  if (payload.k === "m") {
    if (typeof payload.v !== "string" || typeof payload.a !== "string") return null;
    const out: MergeTokenPayload = { k: "m", v: payload.v, a: payload.a, n: payload.n, e: payload.e };
    return out;
  }
  return null;
}
