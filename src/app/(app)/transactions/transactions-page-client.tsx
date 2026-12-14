"use client";

import { TransactionsView } from "@/features/transactions/components/transactions-view";
import { useTransactionFilters } from "@/features/transactions/hooks/use-transaction-filters";

/** Binds the URL to the view. Kept separate so the view itself stays URL-agnostic. */
export function TransactionsPageClient() {
  const { filters, setFilters, clearFilters } = useTransactionFilters();
  return (
    <TransactionsView
      filters={filters}
      onFiltersChange={setFilters}
      onClearFilters={clearFilters}
    />
  );
}
