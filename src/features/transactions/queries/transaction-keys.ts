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
};
