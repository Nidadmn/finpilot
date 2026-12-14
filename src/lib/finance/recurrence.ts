import {
  addDays,
  addMonths,
  daysBetween,
  monthsBetween,
  toMonthKey,
  type CalendarDate,
} from "./calendar-date";

export type Frequency = "WEEKLY" | "MONTHLY" | "YEARLY";

export type Schedule = {
  startDate: CalendarDate;
  frequency: Frequency;
  /** Every `interval` weeks, months or years. 1 or more. */
  interval: number;
  /** Last day an occurrence may fall on, inclusive. */
  endDate?: CalendarDate;
};

/**
 * The n-th occurrence (0 is the start), always computed from the start date
 * and never from the previous occurrence. That keeps the anchor day: a
 * schedule starting on 31 January falls on 28 February and on 31 March
 * again, where chaining would drift to the 28th for good.
 */
export function occurrence(schedule: Schedule, n: number): CalendarDate {
  const { startDate, frequency, interval } = schedule;
  switch (frequency) {
    case "WEEKLY":
      return addDays(startDate, 7 * interval * n);
    case "MONTHLY":
      return addMonths(startDate, interval * n);
    case "YEARLY":
      return addMonths(startDate, 12 * interval * n);
  }
}

/** An index whose occurrence is on or before `date`, so callers only step forward. */
function lowerBound(schedule: Schedule, date: CalendarDate): number {
  const { startDate, frequency, interval } = schedule;
  if (date <= startDate) return 0;
  if (frequency === "WEEKLY") {
    return Math.floor(daysBetween(startDate, date) / (7 * interval));
  }
  const months = monthsBetween(toMonthKey(startDate), toMonthKey(date));
  const step = frequency === "MONTHLY" ? interval : 12 * interval;
  return Math.max(Math.floor(months / step) - 1, 0);
}

function assertValid(schedule: Schedule) {
  if (!Number.isInteger(schedule.interval) || schedule.interval < 1) {
    throw new RangeError(`Interval must be a whole number of at least 1`);
  }
}

/** The first occurrence on or after `date`, or null once the schedule has ended. */
export function nextOccurrence(
  schedule: Schedule,
  date: CalendarDate,
): CalendarDate | null {
  assertValid(schedule);
  let n = lowerBound(schedule, date);
  while (occurrence(schedule, n) < date) n += 1;
  const next = occurrence(schedule, n);
  return schedule.endDate && next > schedule.endDate ? null : next;
}

/** Every occurrence from `from` to `to`, both inclusive, oldest first. */
export function occurrencesBetween(
  schedule: Schedule,
  from: CalendarDate,
  to: CalendarDate,
): CalendarDate[] {
  assertValid(schedule);
  const last = schedule.endDate && schedule.endDate < to ? schedule.endDate : to;
  const dates: CalendarDate[] = [];
  let n = lowerBound(schedule, from);
  for (
    let date = occurrence(schedule, n);
    date <= last;
    date = occurrence(schedule, ++n)
  ) {
    if (date >= from) dates.push(date);
  }
  return dates;
}

export type DueStatus = "overdue" | "due-soon" | "scheduled" | "ended";

/** How urgent the next unpaid occurrence is. "Soon" means within `soonDays`. */
export function dueStatus(
  next: CalendarDate | null,
  today: CalendarDate,
  soonDays = 7,
): DueStatus {
  if (next === null) return "ended";
  const days = daysBetween(today, next);
  if (days < 0) return "overdue";
  return days <= soonDays ? "due-soon" : "scheduled";
}
