import type { ApiIssue } from "@/lib/api/api-error-body";
import type { CalendarDate } from "@/lib/finance/calendar-date";
import { formatCalendarDate } from "@/lib/finance/format";
import type { ContributionInput, GoalInput } from "../schemas/goal.schema";

/** A deadline must leave time to save: strictly after the day the goal starts. */
export function goalIssues(input: GoalInput, startsOn: CalendarDate): ApiIssue[] {
  if (input.targetDate && input.targetDate <= startsOn) {
    return [
      {
        path: "targetDate",
        message: `Pick a date after ${formatCalendarDate(startsOn)}`,
      },
    ];
  }
  return [];
}

/** Money can be added between the goal's start and today, never in the future. */
export function contributionIssues(
  input: ContributionInput,
  context: { createdOn: CalendarDate; today: CalendarDate },
): ApiIssue[] {
  if (input.date > context.today) {
    return [{ path: "date", message: "The date can't be in the future" }];
  }
  if (input.date < context.createdOn) {
    return [
      {
        path: "date",
        message: `The goal started on ${formatCalendarDate(context.createdOn)}`,
      },
    ];
  }
  return [];
}
