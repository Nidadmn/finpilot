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
