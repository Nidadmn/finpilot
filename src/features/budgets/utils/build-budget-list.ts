import { calculateBudgetUsage } from "@/lib/finance/budget";
import { addMoney } from "@/lib/finance/money";
import type { Flow } from "@/lib/finance/summary";
import type { Budget, BudgetList } from "../schemas/budget.schema";

/** Every budget with its usage in the month, the most used first. */
export function buildBudgetList(
  budgets: readonly Budget[],
  flows: readonly Flow[],
  month: string,
): BudgetList {
  const withUsage = budgets.map((budget) => ({
    ...budget,
    usage: calculateBudgetUsage({
      limit: budget.monthlyLimit,
      categoryId: budget.categoryId,
      month,
      flows,
    }),
  }));
  withUsage.sort(
    (a, b) => b.usage.ratio - a.usage.ratio || a.categoryId.localeCompare(b.categoryId),
  );
  return {
    month,
    budgets: withUsage,
    total: withUsage.reduce(
      (sum, b) => ({
        limit: addMoney(sum.limit, b.usage.limit),
        spent: addMoney(sum.spent, b.usage.spent),
      }),
      { limit: 0, spent: 0 },
    ),
  };
}
