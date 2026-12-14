import type { Category } from "@/features/categories/schemas/category.schema";
import type { ApiIssue } from "@/lib/api/api-error-body";
import type { RecurringInput } from "../schemas/recurring.schema";

export function recurringIssues(
  input: RecurringInput,
  context: { categories: readonly Category[] },
): ApiIssue[] {
  const issues: ApiIssue[] = [];
  const category = context.categories.find((c) => c.id === input.categoryId);
  if (!category) {
    issues.push({ path: "categoryId", message: "Category does not exist" });
  } else if (category.type !== input.type) {
    issues.push({
      path: "categoryId",
      message: `Pick an ${input.type === "INCOME" ? "income" : "expense"} category`,
    });
  }
  if (input.endDate && input.endDate < input.startDate) {
    issues.push({ path: "endDate", message: "End date must be on or after the start" });
  }
  return issues;
}
