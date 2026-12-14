import type { CalendarDate } from "./calendar-date";
import type { Money } from "./money";

const moneyFormatter = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
});

/** 125050 -> "₺1.250,50". Formatting only: never parse this back into money. */
export function formatMoney(minor: Money): string {
  return moneyFormatter.format(minor / 100);
}

/** Income shows "+", expense shows a true minus sign, so the direction is never colour-only. */
export function formatSignedMoney(minor: Money, type: "INCOME" | "EXPENSE"): string {
  return `${type === "INCOME" ? "+" : "−"}${formatMoney(Math.abs(minor))}`;
}

/** 125050 -> "1250.50", the format the amount input accepts back. */
export function formatMoneyInput(minor: Money): string {
  const sign = minor < 0 ? "-" : "";
  const abs = Math.abs(minor);
  return `${sign}${Math.trunc(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const monthFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const shortMonthFormatter = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  timeZone: "UTC",
});

function utcMillis(year: number, month: number, day = 1): number {
  return Date.UTC(year, month - 1, day);
}

/**
 * "2026-11-12" -> "12 Nov 2026". The date is built and formatted in UTC, so
 * the viewer's time zone can never move it to a neighbouring day.
 */
export function formatCalendarDate(date: CalendarDate): string {
  const [year, month, day] = date.split("-").map(Number);
  return dateFormatter.format(utcMillis(year ?? 0, month ?? 1, day ?? 1));
}

/** "2026-11" -> "November 2026" */
export function formatMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return monthFormatter.format(utcMillis(year ?? 0, month ?? 1));
}

/** "2026-11" -> "Nov" */
export function formatShortMonth(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return shortMonthFormatter.format(utcMillis(year ?? 0, month ?? 1));
}

const dayMonthFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2026-11-12" -> "12 Nov", for axis ticks where the year is implied. */
export function formatDayMonth(date: CalendarDate): string {
  const [year, month, day] = date.split("-").map(Number);
  return dayMonthFormatter.format(utcMillis(year ?? 0, month ?? 1, day ?? 1));
}

const compactNumber = new Intl.NumberFormat("en-GB", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/** 4250000 kuruş -> "₺42.5k", for chart axes. Negative values keep their sign. */
export function formatAxisMoney(minor: Money): string {
  const sign = minor < 0 ? "-" : "";
  return `${sign}₺${compactNumber.format(Math.abs(minor) / 100)}`;
}
