import type { Transaction } from "../schemas/transaction.schema";
import type { TransactionQuery } from "../schemas/transaction-query.schema";

export type TransactionPage = {
  data: Transaction[];
  meta: { page: number; pageSize: number; total: number };
};

/** Newest first. Ties are broken by id so the order is always deterministic. */
function byNewest(a: Transaction, b: Transaction): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  if (a.id !== b.id) return a.id < b.id ? 1 : -1;
  return 0;
}

/** Pure: filters, sorts and paginates. Never mutates its input. */
export function queryTransactions(
  all: readonly Transaction[],
  query: TransactionQuery,
): TransactionPage {
  const needle = query.search?.toLowerCase();

  const filtered = all.filter((t) => {
    if (query.type && t.type !== query.type) return false;
    if (query.categoryId && t.categoryId !== query.categoryId) return false;
    if (query.startDate && t.date < query.startDate) return false;
    if (query.endDate && t.date > query.endDate) return false;
    if (needle && !`${t.title} ${t.note ?? ""}`.toLowerCase().includes(needle)) {
      return false;
    }
    return true;
  });

  filtered.sort(byNewest);

  const offset = (query.page - 1) * query.pageSize;
  return {
    data: filtered.slice(offset, offset + query.pageSize),
    meta: { page: query.page, pageSize: query.pageSize, total: filtered.length },
  };
}
