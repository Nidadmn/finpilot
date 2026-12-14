import type { CalendarDate } from "./calendar-date";
import type { Money } from "./money";

/** BCP 47 tags behind each UI language. Amounts are always Turkish lira. */
export const FORMAT_LOCALE = { tr: "tr-TR", en: "en-GB" } as const;
export type FormatLocale = keyof typeof FORMAT_LOCALE;

function utcMillis(year: number, month: number, day = 1): number {
  return Date.UTC(year, month - 1, day);
}

function dateParts(date: string): [number, number, number] {
  const [year, month, day] = date.split("-").map(Number);
  return [year ?? 0, month ?? 1, day ?? 1];
}

export type Format = {
  /** 125050 -> "₺1.250,50" (tr) or "₺1,250.50" (en). Never parse this back. */
  money: (minor: Money) => string;
  /** Income shows "+", expense a true minus sign, so direction is never colour-only. */
  signedMoney: (minor: Money, type: "INCOME" | "EXPENSE") => string;
  /** 4250000 -> "₺42,5 B" (tr) or "₺42.5k" (en), for chart axes. */
  axisMoney: (minor: Money) => string;
  /** "2026-11-12" -> "12 Kas 2026" / "12 Nov 2026", always in UTC. */
  date: (date: CalendarDate) => string;
  /** "2026-11-12" -> "12 Kas" / "12 Nov". */
  dayMonth: (date: CalendarDate) => string;
  /** "2026-11" -> "Kasım 2026" / "November 2026". */
  monthKey: (monthKey: string) => string;
  /** "2026-11" -> "Kas" / "Nov". */
  shortMonth: (monthKey: string) => string;
  /** 0.123 -> "%12" / "12%". */
  percent: (ratio: number) => string;
  /** 0.123 -> "+%12" / "+12%", zero without a sign. */
  signedPercent: (ratio: number) => string;
  /** 1.25 -> "1,3" / "1.3". */
  decimal: (value: number, digits?: number) => string;
};

const cache = new Map<FormatLocale, Format>();

/** Formatters for one UI language, built once and reused. */
export function getFormat(locale: FormatLocale): Format {
  const cached = cache.get(locale);
  if (cached) return cached;

  const tag = FORMAT_LOCALE[locale];
  const money = new Intl.NumberFormat(tag, {
    style: "currency",
    currency: "TRY",
    currencyDisplay: "narrowSymbol",
  });
  const compact = new Intl.NumberFormat(tag, {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const utc = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(tag, { ...options, timeZone: "UTC" });
  const date = utc({ day: "numeric", month: "short", year: "numeric" });
  const dayMonth = utc({ day: "numeric", month: "short" });
  const month = utc({ month: "long", year: "numeric" });
  const shortMonth = utc({ month: "short" });
  const percent = new Intl.NumberFormat(tag, {
    style: "percent",
    maximumFractionDigits: 0,
  });
  const signedPercent = new Intl.NumberFormat(tag, {
    style: "percent",
    maximumFractionDigits: 0,
    signDisplay: "exceptZero",
  });

  const format: Format = {
    money: (minor) => money.format(minor / 100),
    signedMoney: (minor, type) =>
      `${type === "INCOME" ? "+" : "−"}${money.format(Math.abs(minor) / 100)}`,
    axisMoney: (minor) =>
      `${minor < 0 ? "-" : ""}₺${compact.format(Math.abs(minor) / 100)}`,
    date: (value) => date.format(utcMillis(...dateParts(value))),
    dayMonth: (value) => dayMonth.format(utcMillis(...dateParts(value))),
    monthKey: (key) => {
      const [y, m] = dateParts(key);
      return month.format(utcMillis(y, m));
    },
    shortMonth: (key) => {
      const [y, m] = dateParts(key);
      return shortMonth.format(utcMillis(y, m));
    },
    percent: (ratio) => percent.format(ratio),
    signedPercent: (ratio) => signedPercent.format(ratio),
    decimal: (value, digits = 1) =>
      new Intl.NumberFormat(tag, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(value),
  };
  cache.set(locale, format);
  return format;
}

/*
 * English shortcuts. Messages written outside the UI (API errors, CSV
 * problems) are English and translated on screen, so they format in English.
 */
const en = getFormat("en");
export const formatMoney = en.money;
export const formatSignedMoney = en.signedMoney;
export const formatAxisMoney = en.axisMoney;
export const formatCalendarDate = en.date;
export const formatDayMonth = en.dayMonth;
export const formatMonthKey = en.monthKey;
export const formatShortMonth = en.shortMonth;

/** 125050 -> "1250.50", the format the amount input accepts back. */
export function formatMoneyInput(minor: Money): string {
  const sign = minor < 0 ? "-" : "";
  const abs = Math.abs(minor);
  return `${sign}${Math.trunc(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}
