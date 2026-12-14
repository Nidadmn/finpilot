"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import {
  LOCALE_COOKIE,
  LOCALES,
  localizePath,
  stripLocale,
  type Locale,
} from "@/i18n/config";
import { useI18n } from "@/i18n/i18n-provider";

function remember(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

function Links({ search }: { search: string }) {
  const { t, locale } = useI18n();
  const path = stripLocale(usePathname());
  return (
    <nav
      aria-label={t.language.label}
      className="flex items-center rounded-lg border border-line bg-surface p-0.5 shadow-card"
    >
      {LOCALES.map((option) => (
        <Link
          key={option}
          href={`${localizePath(path, option)}${search}`}
          hrefLang={option}
          lang={option}
          aria-current={option === locale ? "true" : undefined}
          title={t.language[option]}
          onClick={() => remember(option)}
          className={`grid h-7 min-w-9 place-items-center rounded-md px-2 text-xs font-semibold uppercase tracking-wide transition-colors ${
            option === locale ? "bg-surface-3 text-ink" : "text-ink-3 hover:text-ink"
          }`}
        >
          <span aria-hidden>{option}</span>
          <span className="sr-only">{t.language[option]}</span>
        </Link>
      ))}
    </nav>
  );
}

function WithSearch() {
  const query = useSearchParams().toString();
  return <Links search={query ? `?${query}` : ""} />;
}

/** TR | EN. Switching keeps the page and its filters. */
export function LanguageSwitch() {
  // Reading the query string opts out of static rendering, so it streams in;
  // until then the links work without it.
  return (
    <Suspense fallback={<Links search="" />}>
      <WithSearch />
    </Suspense>
  );
}
