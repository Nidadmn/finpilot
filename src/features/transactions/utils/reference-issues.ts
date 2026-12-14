import type { Account } from "@/features/accounts/schemas/account.schema";
import type { Category } from "@/features/categories/schemas/category.schema";
import type { ApiIssue } from "@/lib/api/api-error-body";
import type { CreateTransactionInput } from "../schemas/transaction.schema";

/**
 * Rules the schema cannot check because it does not know the other records:
 * the account and category must exist, and the category must be of the same
 * type (an income can never be filed under an expense category).
 */
export function referenceIssues(
  input: Pick<CreateTransactionInput, "accountId" | "categoryId" | "type">,
  context: { accounts: readonly Account[]; categories: readonly Category[] },
): ApiIssue[] {
  const issues: ApiIssue[] = [];

  if (!context.accounts.some((a) => a.id === input.accountId)) {
    issues.push({ path: "accountId", message: "Account not found" });
  }

  const category = context.categories.find((c) => c.id === input.categoryId);
  if (!category) {
    issues.push({ path: "categoryId", message: "Category not found" });
  } else if (category.type !== input.type) {
    issues.push({
      path: "categoryId",
      message: `Pick an ${input.type === "INCOME" ? "income" : "expense"} category`,
    });
  }

  return issues;
}
