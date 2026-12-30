import fs from "node:fs";
import path from "node:path";
import type { Channel, ContactMessage, Resource, Video } from "@/lib/types";

/**
 * Bump whenever the preview-DB shape or the seed behaviour changes. Older
 * preview files are discarded automatically so stale demo data can never leak
 * into a fresh local preview.
 */
const MOCK_DB_VERSION = 2;

export interface MockDb {
  version: number;
  channels: Channel[];
  videos: Video[];
  resources: Resource[];
  messages: ContactMessage[];
}

/**
 * Clean seed: Play To Course ships with NO demo creators, videos or resources.
 * Real channels and posts are added from the admin console (or Supabase).
 */
export function seedMockDb(): MockDb {
  return {
    version: MOCK_DB_VERSION,
    channels: [],
    videos: [],
    resources: [],
    messages: [],
  };
}

/**
 * Local preview fallback only. On Vercel serverless this lives in /tmp and is
 * ephemeral — connect Supabase for durable production data.
 */
export function getMockDbPath(): string {
  if (process.env.MOCK_DB_PATH?.trim()) return process.env.MOCK_DB_PATH.trim();
  if (process.env.VERCEL) return "/tmp/play-to-course-mock-db.json";
  return path.join(process.cwd(), ".data", "mock-db.json");
}

export function getMockUploadsDir(): string {
  if (process.env.MOCK_UPLOADS_DIR?.trim()) return process.env.MOCK_UPLOADS_DIR.trim();
  if (process.env.VERCEL) return "/tmp/play-to-course-mock-uploads";
  return path.join(process.cwd(), ".data", "uploads");
}

export function readMockDb(): MockDb {
  const dbPath = getMockDbPath();
  try {
    if (fs.existsSync(dbPath)) {
      const raw = fs.readFileSync(dbPath, "utf8");
      const parsed = JSON.parse(raw) as Partial<MockDb>;
      if (
        parsed.version === MOCK_DB_VERSION &&
        Array.isArray(parsed.channels) &&
        Array.isArray(parsed.videos) &&
        Array.isArray(parsed.resources)
      ) {
        return {
          version: MOCK_DB_VERSION,
          channels: parsed.channels,
          videos: parsed.videos,
          resources: parsed.resources,
          messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        };
      }
    }
  } catch {
    // Corrupt or unreadable preview store — reset it below.
  }
  // First run (or outdated/corrupt store): materialise the clean seed on disk so
  // the preview DB is a real file from the very first page load.
  return resetMockDb();
}

export function writeMockDb(db: MockDb): void {
  const dbPath = getMockDbPath();
  try {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.writeFileSync(dbPath, JSON.stringify({ ...db, version: MOCK_DB_VERSION }, null, 2), "utf8");
  } catch {
    // Read-only filesystem: preview mutations won't persist, UI still responds.
  }
}

export function resetMockDb(): MockDb {
  const db = seedMockDb();
  writeMockDb(db);
  return db;
}
