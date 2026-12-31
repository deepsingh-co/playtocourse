import fs from "node:fs";
import path from "node:path";
import type { Channel, Resource, Video } from "@/lib/types";
import { SEED_CHANNELS, SEED_RESOURCES, SEED_VIDEOS } from "@/lib/mock-data";

export interface MockDb {
  channels: Channel[];
  videos: Video[];
  resources: Resource[];
}

export function seedMockDb(): MockDb {
  return {
    channels: structuredClone(SEED_CHANNELS),
    videos: structuredClone(SEED_VIDEOS),
    resources: structuredClone(SEED_RESOURCES),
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
      if (Array.isArray(parsed.channels) && Array.isArray(parsed.videos) && Array.isArray(parsed.resources)) {
        return { channels: parsed.channels, videos: parsed.videos, resources: parsed.resources };
      }
    }
  } catch {
    // Corrupt or unreadable preview store — reset it below.
  }
  // First run (or corrupt store): materialise the seed on disk so the preview
  // DB is a real file from the very first page load.
  return resetMockDb();
}

export function writeMockDb(db: MockDb): void {
  const dbPath = getMockDbPath();
  try {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // Read-only filesystem: preview mutations won't persist, UI still responds.
  }
}

export function resetMockDb(): MockDb {
  const db = seedMockDb();
  writeMockDb(db);
  return db;
}
