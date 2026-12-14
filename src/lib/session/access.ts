import { localizePath, type Locale } from "@/i18n/config";

/** Pages anyone may open; every other page needs an account or the demo. */
export const AUTH_PAGES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
] as const;

export type AccessInput = {
  locale: Locale;
  /** Path without the language, e.g. "/budgets". */
  path: string;
  search: string;
  /** A session cookie is present. Only the server can tell if it is valid. */
  signedIn: boolean;
  demo: boolean;
  /** False when the whole site is a demo: there is nothing to sign in to. */
  accounts: boolean;
  /** False when this build cannot send email: no password reset pages. */
  email?: boolean;
};

/** Pages that only work when the site can send email. */
const EMAIL_PAGES = ["/forgot-password", "/reset-password"];

/**
 * Where a page request should go: on, or redirected. An optimistic check on
 * cookies only; the API re-checks the session on every request.
 */
export function pageAccess(input: AccessInput): { redirect: string } | null {
  const { locale, path, search, signedIn, demo, accounts, email = true } = input;
  const isAuthPage = (AUTH_PAGES as readonly string[]).includes(path);

  if (accounts && !signedIn && !email && EMAIL_PAGES.includes(path)) {
    return { redirect: localizePath("/login", locale) };
  }

  if (isAuthPage) {
    return signedIn || !accounts ? { redirect: localizePath("/", locale) } : null;
  }
  if (signedIn || demo) return null;

  const back = localizePath(path, locale) + search;
  return {
    redirect: `${localizePath("/login", locale)}?next=${encodeURIComponent(back)}`,
  };
}

/**
 * Where to go after signing in. Only a path on this site is accepted, so a
 * crafted link cannot send the user to another site ("//evil.com", "https:").
 */
export function safeNext(next: string | null | undefined, fallback: string): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }
  return next;
}
