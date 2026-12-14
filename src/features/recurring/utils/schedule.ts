import { addDays, type CalendarDate } from "@/lib/finance/calendar-date";
import {
  dueStatus,
  nextOccurrence,
  occurrencesBetween,
  type DueStatus,
  type Schedule,
} from "@/lib/finance/recurrence";
import type { Recurring } from "../schemas/recurring.schema";

export function scheduleOf(rule: Recurring): Schedule {
  return {
    startDate: rule.startDate,
    frequency: rule.frequency,
    interval: rule.interval,
    endDate: rule.endDate,
  };
}

/** The first day an unpaid occurrence can fall on. */
export function unpaidFrom(rule: Recurring): CalendarDate {
  return rule.paidThrough ? addDays(rule.paidThrough, 1) : rule.startDate;
}

/** The oldest occurrence not yet recorded, or null when the schedule has ended. */
export function nextDue(rule: Recurring): CalendarDate | null {
  return nextOccurrence(scheduleOf(rule), unpaidFrom(rule));
}

export function statusOf(rule: Recurring, today: CalendarDate): DueStatus {
  return dueStatus(nextDue(rule), today);
}

/** Every occurrence still to record up to and including `through`. */
export function unpaidThrough(rule: Recurring, through: CalendarDate): CalendarDate[] {
  return occurrencesBetween(scheduleOf(rule), unpaidFrom(rule), through);
}
