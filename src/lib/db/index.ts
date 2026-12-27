import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

type Database = LibSQLDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __playToCourseClient?: Client;
  __playToCourseDb?: Database;
};

function createDb(): { client: Client; db: Database } {
  const url = process.env.DATABASE_URL?.trim() || "file:./data/playtocourse.db";
  const authToken = process.env.DATABASE_AUTH_TOKEN?.trim() || undefined;

  if (url.startsWith("file:")) {
    const filePath = url.slice("file:".length);
    const dir = path.dirname(path.resolve(/*turbopackIgnore: true*/ process.cwd(), filePath));
    fs.mkdirSync(dir, { recursive: true });
  }

  const client = createClient({ url, authToken });
  const db = drizzle(client, { schema });
  return { client, db };
}

const created = globalForDb.__playToCourseDb && globalForDb.__playToCourseClient
  ? { client: globalForDb.__playToCourseClient, db: globalForDb.__playToCourseDb }
  : createDb();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__playToCourseClient = created.client;
  globalForDb.__playToCourseDb = created.db;
}

export const db = created.db;
export const rawClient = created.client;
export { schema };
