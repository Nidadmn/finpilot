import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { MIN_PASSWORD_LENGTH } from "@/features/auth/password-policy";
import { getDatabase, type Database } from "./db/client";
import * as schema from "./db/schema";

/**
 * Hosts the sign-in endpoints answer on when BETTER_AUTH_URL is not set:
 * local development and Vercel's production and preview URLs.
 */
const ALLOWED_HOSTS = ["localhost:*", "127.0.0.1:*", "*.vercel.app"];

/**
 * Email and password accounts. Passwords are hashed (scrypt) by Better Auth,
 * sessions are rows in Postgres referenced by an httpOnly cookie.
 */
export function createAuth(db: Database) {
  const fixedUrl = process.env.BETTER_AUTH_URL;
  return betterAuth({
    appName: "FinPilot",
    database: drizzleAdapter(db, { provider: "pg", schema }),
    baseURL: fixedUrl ?? { allowedHosts: ALLOWED_HOSTS },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      // Signing up signs the user in; there is no email service to verify with yet.
      autoSignIn: true,
    },
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;

const cache = globalThis as typeof globalThis & { __finpilotAuth?: Promise<Auth> };

/** One auth instance per server process, created once the database is ready. */
export function getAuth(): Promise<Auth> {
  cache.__finpilotAuth ??= getDatabase()
    .then(createAuth)
    .catch((error: unknown) => {
      cache.__finpilotAuth = undefined;
      throw error;
    });
  return cache.__finpilotAuth;
}
