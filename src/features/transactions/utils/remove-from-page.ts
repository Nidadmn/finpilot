import type { TransactionPage } from "../schemas/transaction-page.schema";

/**
 * The page as it will look once the transaction is gone: used for an
 * optimistic update before the server confirms. Pages without the row are
 * returned unchanged (same object), so React Query skips re-rendering them.
 */
export function removeFromPage(page: TransactionPage, id: string): TransactionPage {
  if (!page.data.some((t) => t.id === id)) return page;
  return {
    data: page.data.filter((t) => t.id !== id),
    meta: { ...page.meta, total: Math.max(0, page.meta.total - 1) },
  };
}
