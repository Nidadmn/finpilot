import type { ListTransactionsParams } from "../services/transaction.service";

/** Drops unset filters so {} and { type: undefined } share one cache entry. */
function definedOnly(params: ListTransactionsParams): ListTransactionsParams {
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined),
  ) as ListTransactionsParams;
}

/**
 * Hierarchical keys: invalidating transactionKeys.all refreshes every
 * transaction query; transactionKeys.lists() refreshes every list but not
 * (future) detail queries.
 */
export const transactionKeys = {
  all: ["transactions"] as const,
  lists: () => [...transactionKeys.all, "list"] as const,
  list: (params: ListTransactionsParams = {}) =>
    [...transactionKeys.lists(), definedOnly(params)] as const,
  /**
   * Summaries are derived from transactions, so they live under the same root:
   * any write that invalidates transactionKeys.all refreshes them too.
   */
  summaries: () => [...transactionKeys.all, "summary"] as const,
  summary: (month: string, months: number) =>
    [...transactionKeys.summaries(), { month, months }] as const,
};
