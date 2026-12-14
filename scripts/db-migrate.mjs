// Applies the SQL migrations in ./drizzle to the Postgres database configured in the
// environment (DATABASE_URL, or the name a Neon integration gave it).
// Runs before every Vercel build (see "vercel-build" in package.json).
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { findDatabaseUrl } from "../src/lib/config/database-url.mjs";

const found = findDatabaseUrl(process.env);
if (!found) {
  // The demo still works without a database; accounts will not until one is set.
  console.warn(
    "[db:migrate] No database URL (DATABASE_URL or *_DATABASE_URL / *_POSTGRES_URL): skipping migrations.",
  );
  process.exit(0);
}

console.log(`[db:migrate] Using ${found.name}.`);
const client = postgres(found.url, { max: 1, prepare: false });
try {
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.log("[db:migrate] Database is up to date.");
} finally {
  await client.end();
}
