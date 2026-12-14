import { NextResponse, type NextRequest } from "next/server";
import { isLocale, LOCALE_COOKIE, localizePath, negotiateLocale } from "@/i18n/config";

/**
 * Every page lives under /tr or /en. A bare URL is redirected to the user's
 * saved choice, else to the best match for the browser's languages.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (isLocale(pathname.split("/")[1])) return;

  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(saved)
    ? saved
    : negotiateLocale(request.headers.get("accept-language"));
  const url = request.nextUrl.clone();
  url.pathname = localizePath(pathname, locale);
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip Next internals, the mock API and any file with an extension
  // (favicon.ico, mockServiceWorker.js).
  matcher: ["/((?!_next/|api/|.*\\.[^/]+$).*)"],
};
