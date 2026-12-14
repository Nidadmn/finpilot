import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config";

/**
 * The language of the page that asked for the email. Every link carries a
 * callbackURL such as "/en/reset-password", whose first segment is the locale.
 */
export function localeFromLink(link: string): Locale {
  try {
    const callback = new URL(link).searchParams.get("callbackURL") ?? "";
    const first = new URL(callback, "http://x").pathname.split("/")[1];
    return isLocale(first) ? first : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}
