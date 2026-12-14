import { getFormat, type Format } from "@/lib/finance/format";
import { localizePath, type Locale } from "./config";
import { en, type Dictionary } from "./dictionaries/en";
import { tr } from "./dictionaries/tr";
import { translateMessage } from "./messages";

const dictionaries: Record<Locale, Dictionary> = { tr, en };

export type I18n = {
  locale: Locale;
  /** Text for the current language. */
  t: Dictionary;
  /** Number and date formatting for the current language. */
  f: Format;
  /** An app path with the language prefix: "/budgets" -> "/tr/budgets". */
  href: (path: string) => string;
  /** A rule or API message (always English) in the current language. */
  tm: (message: string) => string;
  /** A category's display name: built-in categories are translated. */
  categoryName: (
    category: { id: string; name: string } | undefined,
    fallback?: string,
  ) => string;
};

export function createI18n(locale: Locale): I18n {
  const t = dictionaries[locale];
  return {
    locale,
    t,
    f: getFormat(locale),
    href: (path) => localizePath(path, locale),
    tm: (message) => translateMessage(message, locale),
    categoryName: (category, fallback) =>
      category
        ? (t.categories[category.id] ?? category.name)
        : (fallback ?? t.common.uncategorised),
  };
}
