import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { isLocale, type Locale } from "./config";
import { createI18n, type I18n } from "./i18n";

/** The current language from the URL, for Server Components. */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!isLocale(value)) notFound();
  return value;
}

/** Text and formatters for Server Components (pages, layouts, metadata). */
export async function getI18n(): Promise<I18n> {
  return createI18n(await getLocale());
}
