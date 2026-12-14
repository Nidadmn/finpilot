import { localizePath, isLocale, DEFAULT_LOCALE } from "@/i18n/config";

/** The login page in the language the page is shown in. */
export function loginPath(next?: string): string {
  const lang = document.documentElement.lang;
  const path = localizePath("/login", isLocale(lang) ? lang : DEFAULT_LOCALE);
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

let leaving = false;

/**
 * The server said the session is gone (expired or revoked). The session
 * cookie is httpOnly, so ask the server to clear it, then go to the login
 * page, coming back here after signing in.
 */
export async function handleSessionExpired(): Promise<void> {
  if (leaving || typeof window === "undefined") return;
  leaving = true;
  try {
    await fetch("/api/auth/sign-out", { method: "POST" });
  } finally {
    const here = window.location.pathname + window.location.search;
    window.location.assign(loginPath(here));
  }
}
