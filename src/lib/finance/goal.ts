import {
  daysBetween,
  monthsBetween,
  toMonthKey,
  type CalendarDate,
} from "./calendar-date";
import { addMoney, MoneyError, type Money } from "./money";

export type GoalStatus = "completed" | "on-track" | "behind" | "overdue" | "no-deadline";

export type Contribution = { amount: Money; date: CalendarDate };

export type GoalProgress = {
  target: Money;
  saved: Money;
  /** Never negative: saving more than the target leaves nothing remaining. */
  remaining: Money;
  /** saved / target; above 1 when the goal was exceeded. */
  ratio: number;
  status: GoalStatus;
  /** Days until the target date (0 on the day itself, negative when past). */
  daysLeft: number | null;
  /** Calendar months left to save in, counting the current one. */
  monthsLeft: number | null;
  /** What to put aside each remaining month to finish on time. */
  requiredPerMonth: Money | null;
  /** Where a steady saver would be today: the line the status is judged against. */
  expectedSaved: Money | null;
};

/**
 * Progress towards a savings goal on a given day. "On track" means at least
 * as much saved as steady saving from the start date would have reached by
 * today; the deadline is judged in calendar days, so it is timezone-free.
 * Contributions dated after today are not counted yet.
 */
export function calculateGoalProgress(input: {
  target: Money;
  contributions: readonly Contribution[];
  createdOn: CalendarDate;
  targetDate?: CalendarDate;
  today: CalendarDate;
}): GoalProgress {
  const { target, contributions, createdOn, targetDate, today } = input;
  if (!Number.isSafeInteger(target) || target <= 0) {
    throw new MoneyError(`Goal target must be a positive amount, got ${target}`);
  }

  const saved = contributions
    .filter((c) => c.date <= today)
    .reduce((sum, c) => addMoney(sum, c.amount), 0);
  const remaining = Math.max(target - saved, 0);
  const base = { target, saved, remaining, ratio: saved / target };
  const none = {
    daysLeft: null,
    monthsLeft: null,
    requiredPerMonth: null,
    expectedSaved: null,
  };

  if (!targetDate) {
    return { ...base, ...none, status: saved >= target ? "completed" : "no-deadline" };
  }

  const daysLeft = daysBetween(today, targetDate);
  if (saved >= target) return { ...base, ...none, daysLeft, status: "completed" };
  if (daysLeft < 0) return { ...base, ...none, daysLeft, status: "overdue" };

  const monthsLeft = monthsBetween(toMonthKey(today), toMonthKey(targetDate)) + 1;
  const totalDays = daysBetween(createdOn, targetDate);
  const elapsed = Math.min(Math.max(daysBetween(createdOn, today), 0), totalDays);
  const expectedSaved =
    totalDays <= 0 ? target : Math.floor(target * (elapsed / totalDays));

  return {
    ...base,
    daysLeft,
    monthsLeft,
    requiredPerMonth: Math.ceil(remaining / monthsLeft),
    expectedSaved,
    status: saved >= expectedSaved ? "on-track" : "behind",
  };
}
