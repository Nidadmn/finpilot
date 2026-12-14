import { defineConfig } from "drizzle-kit";

/** `npm run db:generate` writes a new SQL migration after a schema change. */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
});
