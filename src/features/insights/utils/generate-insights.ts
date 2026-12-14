import type { BudgetWithUsage } from "@/features/budgets/schemas/budget.schema";
import type { GoalWithProgress } from "@/features/goals/schemas/goal.schema";
import type { RecurringItem } from "@/features/recurring/schemas/recurring.schema";
import {
  addMonthsToKey,
  daysBetween,
  toMonthKey,
  type CalendarDate,
} from "@/lib/finance/calendar-date";
import { addMoney, type Money } from "@/lib/finance/money";
import {
  expenseByCategory,
  inMonth,
  percentChange,
  savingsRate,
  totalsForMonth,
  type Flow,
} from "@/lib/finance/summary";
import type { Insight, InsightSeverity } from "../schemas/insight.schema";

/** Every threshold in one place, so the rules are easy to read and to tune. */
export const THRESHOLDS = {
  /** A category this many times its recent average is a spike... */
  spikeRatio: 1.5,
  /** ...if it is also at least this much more (₺500), so small sums stay quiet. */
  spikeMinIncrease: 50000,
  /** Months of history the average looks back on. */
  spikeLookback: 3,
  /** Total spending change vs last month worth mentioning. */
  spendingChange: 0.2,
  spendingMinChange: 100000,
  /** Saving less than this share of income is low; this much or more is healthy. */
  savingsLow: 0.1,
  savingsHealthy: 0.2,
} as const;

export type InsightInput = {
  month: string;
  today: CalendarDate;
  flows: readonly Flow[];
  budgets: readonly BudgetWithUsage[];
  goals: readonly GoalWithProgress[];
  recurring: readonly RecurringItem[];
};

const SEVERITY_ORDER: Record<InsightSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
  positive: 3,
};

/** Kuruş at stake, used to rank findings of the same severity. */
function impact(insight: Insight): Money {
  switch (insight.rule) {
    case "budget-over":
      return insight.over;
    case "budget-limit":
      return insight.limit - insight.remaining;
    case "spending-spike":
      return insight.amount - insight.average;
    case "spending-up":
    case "spending-down":
      return Math.abs(insight.expense - insight.previous);
    case "savings-low":
    case "savings-healthy":
      return Math.abs(insight.net);
    case "goal-behind":
      return insight.shortfall;
    case "goal-overdue":
      return insight.remaining;
    case "payment-overdue":
    case "payment-due-soon":
      return insight.amount;
    case "no-activity":
      return 0;
  }
}

function budgetInsights(budgets: readonly BudgetWithUsage[]): Insight[] {
  return budgets.flatMap((b): Insight[] => {
    const { spent, limit, remaining, ratio, status } = b.usage;
    if (status === "over") {
      return [
        {
          id: `budget-over:${b.categoryId}`,
          rule: "budget-over",
          severity: "critical",
          categoryId: b.categoryId,
          spent,
          limit,
          over: -remaining,
        },
      ];
    }
    if (status === "warning" || status === "reached") {
      return [
        {
          id: `budget-limit:${b.categoryId}`,
          rule: "budget-limit",
          severity: "warning",
          categoryId: b.categoryId,
          spent,
          limit,
          remaining,
          ratio,
        },
      ];
    }
    return [];
  });
}

/**
 * A category far above its average over the previous months that had any
 * activity at all: months before the user started tracking do not drag the
 * average down and fake a spike.
 */
function spikeInsights(flows: readonly Flow[], month: string): Insight[] {
  const history = Array.from({ length: THRESHOLDS.spikeLookback }, (_, i) =>
    addMonthsToKey(month, -(i + 1)),
  ).filter((m) => inMonth(flows, m).length > 0);
  if (history.length === 0) return [];

  return expenseByCategory(flows, month).flatMap(({ categoryId, amount }): Insight[] => {
    const past = history.map(
      (m) =>
        expenseByCategory(flows, m).find((c) => c.categoryId === categoryId)?.amount ?? 0,
    );
    const average = Math.round(past.reduce((a, b) => addMoney(a, b), 0) / history.length);
    if (average === 0) return [];
    const isSpike =
      amount >= average * THRESHOLDS.spikeRatio &&
      amount - average >= THRESHOLDS.spikeMinIncrease;
    if (!isSpike) return [];
    return [
      {
        id: `spending-spike:${categoryId}`,
        rule: "spending-spike",
        severity: "warning",
        categoryId,
        amount,
        average,
        change: (amount - average) / average,
        months: history.length,
      },
    ];
  });
}

function totalsInsights(flows: readonly Flow[], month: string): Insight[] {
  const current = totalsForMonth(flows, month);
  const previous = totalsForMonth(flows, addMonthsToKey(month, -1));
  const found: Insight[] = [];

  const change = percentChange(current.expense, previous.expense);
  const moved = Math.abs(current.expense - previous.expense);
  if (change !== null && moved >= THRESHOLDS.spendingMinChange) {
    if (change >= THRESHOLDS.spendingChange) {
      found.push({
        id: "spending-up",
        rule: "spending-up",
        severity: "warning",
        expense: current.expense,
        previous: previous.expense,
        change,
      });
    } else if (change <= -THRESHOLDS.spendingChange) {
      found.push({
        id: "spending-down",
        rule: "spending-down",
        severity: "positive",
        expense: current.expense,
        previous: previous.expense,
        change,
      });
    }
  }

  const rate = savingsRate(current);
  if (rate !== null && rate < THRESHOLDS.savingsLow) {
    found.push({
      id: "savings-low",
      rule: "savings-low",
      severity: "warning",
      rate,
      net: current.net,
    });
  } else if (rate !== null && rate >= THRESHOLDS.savingsHealthy) {
    found.push({
      id: "savings-healthy",
      rule: "savings-healthy",
      severity: "positive",
      rate,
      net: current.net,
    });
  }
  return found;
}

function goalInsights(goals: readonly GoalWithProgress[]): Insight[] {
  return goals.flatMap((g): Insight[] => {
    const p = g.progress;
    if (p.status === "overdue") {
      return [
        {
          id: `goal-overdue:${g.id}`,
          rule: "goal-overdue",
          severity: "critical",
          goalId: g.id,
          name: g.name,
          remaining: p.remaining,
        },
      ];
    }
    if (
      p.status === "behind" &&
      p.expectedSaved !== null &&
      p.requiredPerMonth !== null
    ) {
      return [
        {
          id: `goal-behind:${g.id}`,
          rule: "goal-behind",
          severity: "warning",
          goalId: g.id,
          name: g.name,
          shortfall: p.expectedSaved - p.saved,
          requiredPerMonth: p.requiredPerMonth,
        },
      ];
    }
    return [];
  });
}

function paymentInsights(
  items: readonly RecurringItem[],
  today: CalendarDate,
): Insight[] {
  return items.flatMap((r): Insight[] => {
    if (r.nextDue === null) return [];
    const common = {
      recurringId: r.id,
      title: r.title,
      amount: r.amount,
      dueDate: r.nextDue,
    };
    if (r.status === "overdue") {
      return [
        {
          id: `payment-overdue:${r.id}`,
          rule: "payment-overdue",
          severity: "critical",
          ...common,
        },
      ];
    }
    if (r.status === "due-soon") {
      return [
        {
          id: `payment-due-soon:${r.id}`,
          rule: "payment-due-soon",
          severity: "info",
          ...common,
          days: daysBetween(today, r.nextDue),
        },
      ];
    }
    return [];
  });
}

/**
 * Turns the month's numbers into a ranked list of findings: critical first,
 * then warnings, information and good news; within a severity, the most
 * money at stake first. Goals and upcoming payments describe the present,
 * so they only appear when the month shown is the current one.
 */
export function generateInsights(input: InsightInput): Insight[] {
  const { month, today, flows } = input;
  const isCurrentMonth = toMonthKey(today) === month;

  const insights: Insight[] =
    inMonth(flows, month).length === 0
      ? [{ id: "no-activity", rule: "no-activity", severity: "info" }]
      : [
          ...budgetInsights(input.budgets),
          ...spikeInsights(flows, month),
          ...totalsInsights(flows, month),
        ];
  if (isCurrentMonth) {
    insights.push(
      ...goalInsights(input.goals),
      ...paymentInsights(input.recurring, today),
    );
  }

  return insights.sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      impact(b) - impact(a) ||
      a.id.localeCompare(b.id),
  );
}
