"use client";

import { useFlash } from "@/components/ui/flash";
import { useI18n } from "@/i18n/i18n-provider";
import { AddTransactionDialog } from "@/features/transactions/components/add-transaction-dialog";
import { TransactionCsvActions } from "@/features/transactions/components/transaction-csv-actions";
import { ManageTransactions } from "@/features/transactions/components/manage-transactions";
import { useTransactionFilters } from "@/features/transactions/hooks/use-transaction-filters";

/** Binds the URL to the view. Kept separate so the view itself stays URL-agnostic. */
export function TransactionsPageClient() {
  const { filters, setFilters, clearFilters } = useTransactionFilters();
  const { flash, node: flashNode } = useFlash(6000);
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        {flashNode}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <TransactionCsvActions filters={filters} onMessage={flash} />
          <AddTransactionDialog
            onCreated={(created) => flash(t.transactions.added(created.title))}
          />
        </div>
      </div>
      <ManageTransactions
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={clearFilters}
        onMessage={flash}
      />
    </div>
  );
}
