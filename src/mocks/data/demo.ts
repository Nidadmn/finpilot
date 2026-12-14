import {
  addMonths,
  monthsBetween,
  toMonthKey,
  type CalendarDate,
} from "@/lib/finance/calendar-date";
import type { Goal } from "@/features/goals/schemas/goal.schema";
import type { Recurring } from "@/features/recurring/schemas/recurring.schema";
import type { Transaction } from "@/features/transactions/schemas/transaction.schema";

/** Months to move the demo so its latest transaction falls in targetMonth. */
export function monthShiftTo(
  transactions: readonly Transaction[],
  targetMonth: string,
): number {
  if (transactions.length === 0) return 0;
  const latest = transactions.reduce(
    (max, t) => (t.date > max ? t.date : max),
    transactions[0]!.date,
  );
  return monthsBetween(toMonthKey(latest), targetMonth);
}

/**
 * Moves demo data so its latest month becomes targetMonth, keeping the gaps
 * between dates (day 31 clamps in shorter months). Without this the demo
 * would show an empty "this month" as soon as the calendar moved on.
 */
export function anchorToMonth(
  transactions: readonly Transaction[],
  targetMonth: string,
): Transaction[] {
  const shift = monthShiftTo(transactions, targetMonth);
  return transactions.map((t) => ({ ...t, date: addMonths(t.date, shift) }));
}

/** Moves every date of a goal by the same number of months as the transactions. */
export function shiftGoal(goal: Goal, months: number): Goal {
  const move = (date: CalendarDate) => addMonths(date, months);
  return {
    ...goal,
    createdOn: move(goal.createdOn),
    targetDate: goal.targetDate && move(goal.targetDate),
    contributions: goal.contributions.map((c) => ({ ...c, date: move(c.date) })),
  };
}

/** Moves a recurring payment's dates by the same number of months. */
export function shiftRecurring(rule: Recurring, months: number): Recurring {
  const move = (date: CalendarDate) => addMonths(date, months);
  return {
    ...rule,
    startDate: move(rule.startDate),
    endDate: rule.endDate && move(rule.endDate),
    paidThrough: rule.paidThrough && move(rule.paidThrough),
  };
}
