import type { ApiIssue } from "@/lib/api/api-error-body";
import type { Category } from "@/features/categories/schemas/category.schema";
import type { Budget, CreateBudgetInput } from "../schemas/budget.schema";

/**
 * Rules that need other records, so the schema alone cannot check them:
 * a budget limits spending (expense categories only), and one category has
 * at most one budget, otherwise its usage would be counted twice.
 */
export function budgetIssues(
  input: CreateBudgetInput,
  context: {
    categories: readonly Category[];
    budgets: readonly Budget[];
    /** The budget being edited, which may keep its own category. */
    ignoreId?: string;
  },
): ApiIssue[] {
  const category = context.categories.find((c) => c.id === input.categoryId);
  if (!category) return [{ path: "categoryId", message: "Category does not exist" }];
  if (category.type !== "EXPENSE") {
    return [{ path: "categoryId", message: "Budgets are for expense categories" }];
  }
  const taken = context.budgets.some(
    (b) => b.categoryId === input.categoryId && b.id !== context.ignoreId,
  );
  if (taken) {
    return [{ path: "categoryId", message: `${category.name} already has a budget` }];
  }
  return [];
}
