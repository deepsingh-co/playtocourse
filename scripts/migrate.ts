import "./db-utils";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

async function main() {
  const url = process.env.DATABASE_URL?.trim() || "file:./data/playtocourse.db";
  const authToken = process.env.DATABASE_AUTH_TOKEN?.trim() || undefined;

  if (url.startsWith("file:")) {
    const filePath = url.slice("file:".length);
    fs.mkdirSync(path.dirname(path.resolve(process.cwd(), filePath)), { recursive: true });
  }

  const client = createClient({ url, authToken });
  await client.execute(
    "CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY NOT NULL, applied_at TEXT NOT NULL)",
  );

  const dir = path.resolve(process.cwd(), "drizzle");
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();

  const applied = new Set(
    (await client.execute("SELECT name FROM _migrations")).rows.map((r) => String(r.name)),
  );

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`• already applied: ${file}`);
      continue;
    }
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    const statements = sql
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);

    for (const statement of statements) {
      await client.execute(statement);
    }
    await client.execute({
      sql: "INSERT INTO _migrations (name, applied_at) VALUES (?, ?)",
      args: [file, new Date().toISOString()],
    });
    console.log(`✓ applied migration: ${file}`);
  }

  client.close();
  console.log("Database is up to date.");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
