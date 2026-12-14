import { addMonthsToKey, toMonthKey, type CalendarDate } from "./calendar-date";
import { addMoney, subtractMoney, type Money } from "./money";

/** The only fields the calculations need; any transaction shape fits. */
export type Flow = {
  type: "INCOME" | "EXPENSE";
  amount: Money;
  date: CalendarDate;
  categoryId: string;
};

export type Totals = { income: Money; expense: Money; net: Money };

export const ZERO_TOTALS: Totals = { income: 0, expense: 0, net: 0 };

/** Income, expense and their difference. Integer kuruş throughout. */
export function totals(flows: readonly Flow[]): Totals {
  let income = 0;
  let expense = 0;
  for (const f of flows) {
    if (f.type === "INCOME") income = addMoney(income, f.amount);
    else expense = addMoney(expense, f.amount);
  }
  return { income, expense, net: subtractMoney(income, expense) };
}

export function inMonth(flows: readonly Flow[], monthKey: string): Flow[] {
  return flows.filter((f) => toMonthKey(f.date) === monthKey);
}

export function totalsForMonth(flows: readonly Flow[], monthKey: string): Totals {
  return totals(inMonth(flows, monthKey));
}

export type MonthTotals = Totals & { month: string };

/**
 * One entry per month, oldest first, ending at endMonth. Months without
 * transactions are present with zeros, so a chart never skips a month.
 */
export function monthlyTrend(
  flows: readonly Flow[],
  endMonth: string,
  count: number,
): MonthTotals[] {
  const byMonth = new Map<string, Flow[]>();
  for (const f of flows) {
    const key = toMonthKey(f.date);
    byMonth.set(key, [...(byMonth.get(key) ?? []), f]);
  }
  return Array.from({ length: count }, (_, i) => {
    const month = addMonthsToKey(endMonth, i - (count - 1));
    return { month, ...totals(byMonth.get(month) ?? []) };
  });
}

/** Opening balance plus everything that happened up to and including the date. */
export function balanceAsOf(
  initialBalance: Money,
  flows: readonly Flow[],
  date: CalendarDate,
): Money {
  return addMoney(initialBalance, totals(flows.filter((f) => f.date <= date)).net);
}

/**
 * Relative change, e.g. 0.25 for +25 %. Null when there is nothing to compare
 * against: "+∞ %" helps nobody.
 */
export function percentChange(current: Money, previous: Money): number | null {
  if (previous === 0) return null;
  return (current - previous) / Math.abs(previous);
}

/** Share of income kept. Null without income (the ratio is undefined). */
export function savingsRate(t: Totals): number | null {
  return t.income === 0 ? null : t.net / t.income;
}

export type CategoryShare = { categoryId: string; amount: Money; share: number };

/** Expenses per category for a month, largest first. Ties break by id. */
export function expenseByCategory(
  flows: readonly Flow[],
  monthKey: string,
): CategoryShare[] {
  const sums = new Map<string, Money>();
  for (const f of inMonth(flows, monthKey)) {
    if (f.type !== "EXPENSE") continue;
    sums.set(f.categoryId, addMoney(sums.get(f.categoryId) ?? 0, f.amount));
  }
  const total = [...sums.values()].reduce((a, b) => addMoney(a, b), 0);
  return [...sums.entries()]
    .map(([categoryId, amount]) => ({ categoryId, amount, share: amount / total }))
    .sort((a, b) => b.amount - a.amount || a.categoryId.localeCompare(b.categoryId));
}
