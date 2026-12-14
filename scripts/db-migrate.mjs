// Applies the SQL migrations in ./drizzle to the database in DATABASE_URL.
// Runs before every Vercel build (see "vercel-build" in package.json).
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  // The demo still works without a database; accounts will not until one is set.
  console.warn("[db:migrate] DATABASE_URL is not set: skipping migrations.");
  process.exit(0);
}

const client = postgres(url, { max: 1, prepare: false });
try {
  await migrate(drizzle(client), { migrationsFolder: "./drizzle" });
  console.log("[db:migrate] Database is up to date.");
} finally {
  await client.end();
}
