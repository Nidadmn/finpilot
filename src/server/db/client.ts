import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { findDatabaseUrl } from "@/lib/config/database-url.mjs";
import * as schema from "./schema";

/** Either driver: Postgres in production, PGlite on a laptop and in tests. */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

/** The local database can also be closed (tests reopen the same folder). */
export type LocalDatabase = Database & { $client: { close: () => Promise<void> } };

const MIGRATIONS = path.join(process.cwd(), "drizzle");

/**
 * An in-process Postgres (PGlite) with every migration applied. `dataDir`
 * keeps it in a folder; without it the database lives in memory (tests).
 */
export async function createLocalDatabase(dataDir?: string): Promise<LocalDatabase> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  // PGlite creates only the last folder of the path itself.
  if (dataDir) await mkdir(dataDir, { recursive: true });
  const db = drizzle(new PGlite(dataDir), { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS });
  return db;
}

async function connect(): Promise<Database> {
  const url = findDatabaseUrl(process.env)?.url;
  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    // `prepare: false` keeps it working behind a pooler such as Neon's.
    return drizzle(postgres(url, { prepare: false, max: 5 }), { schema });
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "No database URL is set (DATABASE_URL or a Neon-prefixed name). Production needs a Postgres database (see README).",
    );
  }
  // Local development: a Postgres in a git-ignored folder, nothing to install.
  return createLocalDatabase(path.join(process.cwd(), ".data", "pglite"));
}

// Kept on globalThis so hot reloads in development reuse one connection.
const cache = globalThis as typeof globalThis & { __finpilotDb?: Promise<Database> };

export function getDatabase(): Promise<Database> {
  cache.__finpilotDb ??= connect().catch((error: unknown) => {
    cache.__finpilotDb = undefined; // let the next request try again
    throw error;
  });
  return cache.__finpilotDb;
}
