import { addMonths, monthsBetween, toMonthKey } from "@/lib/finance/calendar-date";
import type { Transaction } from "@/features/transactions/schemas/transaction.schema";

/**
 * Moves demo data so its latest month becomes targetMonth, keeping the gaps
 * between dates (day 31 clamps in shorter months). Without this the demo
 * would show an empty "this month" as soon as the calendar moved on.
 */
export function anchorToMonth(
  transactions: readonly Transaction[],
  targetMonth: string,
): Transaction[] {
  if (transactions.length === 0) return [];
  const latest = transactions.reduce(
    (max, t) => (t.date > max ? t.date : max),
    transactions[0]!.date,
  );
  const shift = monthsBetween(toMonthKey(latest), targetMonth);
  return transactions.map((t) => ({ ...t, date: addMonths(t.date, shift) }));
}
