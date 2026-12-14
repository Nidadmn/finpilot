import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import {
  isLocale,
  LOCALE_COOKIE,
  localizePath,
  negotiateLocale,
  stripLocale,
} from "@/i18n/config";
import { pageAccess } from "@/lib/session/access";
import {
  accountsAvailable,
  DEMO_COOKIE,
  emailAvailable,
  isDemoMode,
} from "@/lib/session/app-mode";

/**
 * 1. Every page lives under /tr or /en. A bare URL is redirected to the
 *    user's saved choice, else to the best match for the browser's languages.
 * 2. App pages need an account (a session cookie) or the demo.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split("/")[1];

  if (!isLocale(first)) {
    const saved = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale = isLocale(saved)
      ? saved
      : negotiateLocale(request.headers.get("accept-language"));
    const url = request.nextUrl.clone();
    url.pathname = localizePath(pathname, locale);
    url.search = search;
    return NextResponse.redirect(url);
  }

  const access = pageAccess({
    locale: first,
    path: stripLocale(pathname),
    search,
    signedIn: getSessionCookie(request) !== null,
    accounts: accountsAvailable(),
    email: emailAvailable(),
    demo: isDemoMode(
      undefined,
      `${DEMO_COOKIE}=${request.cookies.get(DEMO_COOKIE)?.value ?? ""}`,
    ),
  });
  if (access) return NextResponse.redirect(new URL(access.redirect, request.url));
}

export const config = {
  // Skip Next internals, the API and any file with an extension
  // (favicon.ico, mockServiceWorker.js).
  matcher: ["/((?!_next/|api/|.*\\.[^/]+$).*)"],
};
