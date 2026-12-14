import { addMonthsToKey, monthRange } from "@/lib/finance/calendar-date";
import type { Money } from "@/lib/finance/money";
import {
  balanceAsOf,
  expenseByCategory,
  monthlyTrend,
  totalsForMonth,
  type Flow,
} from "@/lib/finance/summary";
import type { DashboardSummary } from "../schemas/dashboard-summary.schema";

/** Everything the dashboard shows for one month, from plain data. Pure. */
export function buildDashboardSummary(input: {
  flows: readonly Flow[];
  initialBalance: Money;
  month: string;
  months: number;
}): DashboardSummary {
  const { flows, initialBalance, month, months } = input;
  return {
    month,
    balance: balanceAsOf(initialBalance, flows, monthRange(month).end),
    totals: totalsForMonth(flows, month),
    previousTotals: totalsForMonth(flows, addMonthsToKey(month, -1)),
    trend: monthlyTrend(flows, month, months),
    expenseByCategory: expenseByCategory(flows, month),
  };
}
