/** A calendar day as "YYYY-MM-DD". No time, no timezone. */
export type CalendarDate = string & { readonly __brand: "CalendarDate" };

export class CalendarDateError extends Error {}

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function daysInMonth(year: number, month: number): number {
  // Day 0 of the next month is the last day of this month. Uses UTC only
  // for arithmetic, never for interpretation.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function parseCalendarDate(input: string): CalendarDate {
  const match = PATTERN.exec(input);
  if (!match) throw new CalendarDateError(`Invalid calendar date: "${input}"`);

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new CalendarDateError(`Invalid calendar date: "${input}"`);
  }
  return input as CalendarDate;
}

/** "2026-11-12" -> "2026-11" */
export function toMonthKey(date: CalendarDate): string {
  return date.slice(0, 7);
}

export function isWithinRange(
  date: CalendarDate,
  start: CalendarDate,
  end: CalendarDate,
): boolean {
  // ISO dates sort correctly as plain strings.
  return date >= start && date <= end;
}

export function monthRange(monthKey: string): { start: CalendarDate; end: CalendarDate } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) throw new CalendarDateError(`Invalid month key: "${monthKey}"`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const last = String(daysInMonth(year, month)).padStart(2, "0");
  return {
    start: parseCalendarDate(`${monthKey}-01`),
    end: parseCalendarDate(`${monthKey}-${last}`),
  };
}

/**
 * The calendar day a Date falls on in the viewer's own time zone (what
 * "today" means to them). Inject the Date to keep callers testable.
 */
export function toCalendarDate(date: Date): CalendarDate {
  const y = String(date.getFullYear()).padStart(4, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return parseCalendarDate(`${y}-${m}-${d}`);
}

function parseMonthKey(monthKey: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  const year = Number(match?.[1]);
  const month = Number(match?.[2]);
  if (!match || month < 1 || month > 12) {
    throw new CalendarDateError(`Invalid month key: "${monthKey}"`);
  }
  return { year, month };
}

function monthKeyOf(year: number, month: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

/** "2026-11" + 2 -> "2027-01"; negative counts go back. */
export function addMonthsToKey(monthKey: string, count: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const index = year * 12 + (month - 1) + count;
  return monthKeyOf(Math.floor(index / 12), (index % 12) + 1);
}

/** Whole months from one month key to another ("2026-10" -> "2026-12" is 2). */
export function monthsBetween(from: string, to: string): number {
  const a = parseMonthKey(from);
  const b = parseMonthKey(to);
  return (b.year - a.year) * 12 + (b.month - a.month);
}

/**
 * Moves a date by whole months, clamping to the last day when the target month
 * is shorter: 2026-01-31 + 1 month is 2026-02-28, never 2026-03-03.
 */
export function addMonths(date: CalendarDate, count: number): CalendarDate {
  const target = addMonthsToKey(toMonthKey(date), count);
  const { year, month } = parseMonthKey(target);
  const day = Math.min(Number(date.slice(8, 10)), daysInMonth(year, month));
  return parseCalendarDate(`${target}-${String(day).padStart(2, "0")}`);
}

const MS_PER_DAY = 86_400_000;

/** Days since 1970-01-01 for a calendar day. UTC is only arithmetic here. */
function dayNumber(date: CalendarDate): number {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d) / MS_PER_DAY;
}

/** Whole days from one date to another; negative when `to` is earlier. */
export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return dayNumber(to) - dayNumber(from);
}

/** Moves a date by whole days across month and year ends (and leap days). */
export function addDays(date: CalendarDate, count: number): CalendarDate {
  const moved = new Date((dayNumber(date) + count) * MS_PER_DAY);
  const y = String(moved.getUTCFullYear()).padStart(4, "0");
  const m = String(moved.getUTCMonth() + 1).padStart(2, "0");
  const d = String(moved.getUTCDate()).padStart(2, "0");
  return parseCalendarDate(`${y}-${m}-${d}`);
}
