import { addDays, type CalendarDate } from "@/lib/finance/calendar-date";
import { addMoney } from "@/lib/finance/money";
import type { Recurring, RecurringList } from "../schemas/recurring.schema";
import { nextDue, statusOf, unpaidThrough } from "./schedule";

export const UPCOMING_DAYS = 30;

/** Rules with their next due date, the soonest first (ended ones last). */
export function buildRecurringList(
  rules: readonly Recurring[],
  today: CalendarDate,
): RecurringList {
  const through = addDays(today, UPCOMING_DAYS);
  const items = rules.map((rule) => ({
    ...rule,
    nextDue: nextDue(rule),
    status: statusOf(rule, today),
  }));
  items.sort(
    (a, b) =>
      (a.nextDue ?? "9999").localeCompare(b.nextDue ?? "9999") ||
      a.title.localeCompare(b.title),
  );

  let income = 0;
  let expense = 0;
  for (const rule of rules) {
    const total = unpaidThrough(rule, through).length * rule.amount;
    if (rule.type === "INCOME") income = addMoney(income, total);
    else expense = addMoney(expense, total);
  }
  return { today, items, upcoming: { through, income, expense } };
}
