import { config } from "dotenv";
import fs from "node:fs";
import path from "node:path";

// Load local env first (Next.js convention), then fall back to .env.
for (const file of [".env.local", ".env"]) {
  const full = path.resolve(process.cwd(), file);
  if (fs.existsSync(full)) config({ path: full, quiet: true });
}
