"use client";

import { useFlash } from "@/components/ui/flash";
import { AddTransactionDialog } from "@/features/transactions/components/add-transaction-dialog";
import { TransactionsView } from "@/features/transactions/components/transactions-view";
import { useTransactionFilters } from "@/features/transactions/hooks/use-transaction-filters";

/** Binds the URL to the view. Kept separate so the view itself stays URL-agnostic. */
export function TransactionsPageClient() {
  const { filters, setFilters, clearFilters } = useTransactionFilters();
  const { flash, node: flashNode } = useFlash();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        {flashNode}
        <AddTransactionDialog onCreated={(t) => flash(`Added “${t.title}”.`)} />
      </div>
      <TransactionsView
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={clearFilters}
      />
    </div>
  );
}
