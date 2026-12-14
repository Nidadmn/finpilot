import { addMoney, MoneyError, subtractMoney, type Money } from "./money";
import { inMonth, type Flow } from "./summary";

export type BudgetStatus = "ok" | "warning" | "reached" | "over";

export type BudgetUsage = {
  limit: Money;
  spent: Money;
  /** limit - spent; negative when over budget. */
  remaining: Money;
  /** spent / limit; 1 means exactly at the limit, above 1 means over. */
  ratio: number;
  status: BudgetStatus;
};

/** Share of the limit at which a budget starts to warn. */
export const DEFAULT_WARN_AT = 0.8;

/**
 * How much of a monthly category budget has been used. Only expenses of that
 * category in that calendar month count. Comparisons are done in integer
 * kuruş, so "exactly at the limit" is exact, never a float coincidence.
 */
export function calculateBudgetUsage(input: {
  limit: Money;
  categoryId: string;
  month: string;
  flows: readonly Flow[];
  warnAt?: number;
}): BudgetUsage {
  const { limit, categoryId, month, flows, warnAt = DEFAULT_WARN_AT } = input;
  if (!Number.isSafeInteger(limit) || limit <= 0) {
    throw new MoneyError(`Budget limit must be a positive amount, got ${limit}`);
  }

  const spent = inMonth(flows, month)
    .filter((f) => f.type === "EXPENSE" && f.categoryId === categoryId)
    .reduce((sum, f) => addMoney(sum, f.amount), 0);

  // Compare in kuruş: spent * 100 >= limit * warnAt * 100 avoids float ratios.
  const status: BudgetStatus =
    spent > limit
      ? "over"
      : spent === limit
        ? "reached"
        : spent >= Math.ceil(limit * warnAt)
          ? "warning"
          : "ok";

  return {
    limit,
    spent,
    remaining: subtractMoney(limit, spent),
    ratio: spent / limit,
    status,
  };
}
