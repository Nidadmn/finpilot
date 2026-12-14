import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { MIN_PASSWORD_LENGTH } from "@/features/auth/password-policy";
import { getDatabase, type Database } from "./db/client";
import * as schema from "./db/schema";
import { localeFromLink } from "./email/locale";
import { mailerFromEnv, type Mailer } from "./email/mailer";
import { resetPasswordEmail, verifyEmailEmail } from "./email/messages";

/**
 * Hosts the sign-in endpoints answer on when BETTER_AUTH_URL is not set:
 * local development and Vercel's production and preview URLs.
 */
const ALLOWED_HOSTS = ["localhost:*", "127.0.0.1:*", "*.vercel.app"];

/**
 * Email and password accounts. Passwords are hashed (scrypt) by Better Auth,
 * sessions are rows in Postgres referenced by an httpOnly cookie.
 *
 * With a mailer, users can reset a forgotten password and are sent a link to
 * verify their address. Verification is encouraged, not required: an account
 * works at once, and a banner asks until the address is confirmed.
 */
export function createAuth(
  db: Database,
  { mailer }: { mailer?: Mailer } = { mailer: mailerFromEnv() },
) {
  const fixedUrl = process.env.BETTER_AUTH_URL;
  return betterAuth({
    appName: "FinPilot",
    database: drizzleAdapter(db, { provider: "pg", schema }),
    baseURL: fixedUrl ?? { allowedHosts: ALLOWED_HOSTS },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      autoSignIn: true,
      ...(mailer && {
        sendResetPassword: ({ user, url }) =>
          mailer.send(resetPasswordEmail(localeFromLink(url), user, url)),
        resetPasswordTokenExpiresIn: 60 * 60,
        // A reset signs out every device: whoever knew the old password is out.
        revokeSessionsOnPasswordReset: true,
      }),
    },
    ...(mailer && {
      emailVerification: {
        sendOnSignUp: true,
        autoSignInAfterVerification: true,
        expiresIn: 24 * 60 * 60,
        sendVerificationEmail: ({ user, url }) =>
          mailer.send(verifyEmailEmail(localeFromLink(url), user, url)),
      },
    }),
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
