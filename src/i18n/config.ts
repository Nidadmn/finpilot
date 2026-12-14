export const LOCALES = ["tr", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Turkish first: the app is built for lira and Turkish users. */
export const DEFAULT_LOCALE: Locale = "tr";

/** Remembers an explicit language choice for visits to a bare URL. */
export const LOCALE_COOKIE = "finpilot-locale";

export function isLocale(value: string | undefined): value is Locale {
  return (LOCALES as readonly string[]).includes(value ?? "");
}

/** "/budgets?month=2026-11" -> "/tr/budgets?month=2026-11". */
export function localizePath(path: string, locale: Locale): string {
  if (!path.startsWith("/")) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** "/tr/budgets" -> "/budgets", "/tr" -> "/". Paths without a locale are returned as is. */
export function stripLocale(pathname: string): string {
  const [, first, ...rest] = pathname.split("/");
  if (!isLocale(first)) return pathname;
  return `/${rest.join("/")}`;
}

/**
 * Picks a supported language from an Accept-Language header, honouring
 * q-weights. "en-US,en;q=0.9,tr;q=0.8" -> "en".
 */
export function negotiateLocale(header: string | null): Locale {
  if (!header) return DEFAULT_LOCALE;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.find((p) => p.trim().startsWith("q="));
      const weight = q ? Number(q.trim().slice(2)) : 1;
      return {
        language: tag.toLowerCase().split("-")[0],
        weight: Number.isFinite(weight) ? weight : 0,
        index,
      };
    })
    .filter((entry) => entry.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  return ranked.map((entry) => entry.language).find(isLocale) ?? DEFAULT_LOCALE;
}
