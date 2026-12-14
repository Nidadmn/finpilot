import { parseCalendarDate, type CalendarDate } from "@/lib/finance/calendar-date";

/**
 * The app's users are in Turkey and amounts are in lira, so "today" is the
 * calendar day in Istanbul, whatever time zone the server runs in. At 01:00 in
 * Istanbul a UTC server is still on the previous day; this is not.
 */
export const APP_TIME_ZONE = "Europe/Istanbul";

export function todayIn(timeZone: string, now: Date = new Date()): CalendarDate {
  // en-CA formats as YYYY-MM-DD.
  const text = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return parseCalendarDate(text);
}
