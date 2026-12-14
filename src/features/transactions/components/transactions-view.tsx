"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import {
  useCategories,
  useCategoriesById,
} from "@/features/categories/hooks/use-categories";
import { useI18n } from "@/i18n/i18n-provider";
import { describeError } from "@/lib/api/describe-error";
import { useTransactions } from "../hooks/use-transactions";
import type { Transaction } from "../schemas/transaction.schema";
import {
  hasActiveFilters,
  type TransactionFilters,
  type TransactionFiltersPatch,
} from "../utils/transaction-filters";
import { TransactionFilterBar } from "./transaction-filter-bar";
import { TransactionTable } from "./transaction-table";

/**
 * Container: connects server state to the presentational pieces and picks
 * which of the four states to show (loading, error, empty, data).
 */
export function TransactionsView({
  filters,
  onFiltersChange,
  onClearFilters,
  renderActions,
}: {
  filters: TransactionFilters;
  onFiltersChange: (patch: TransactionFiltersPatch) => void;
  onClearFilters: () => void;
  renderActions?: (transaction: Transaction) => ReactNode;
}) {
  const { t } = useI18n();
  const transactions = useTransactions(filters);
  const categories = useCategories();
  const categoriesById = useCategoriesById();

  let content: ReactNode;
  if (transactions.isPending) {
    content = <TableSkeleton label={t.transactions.loading} />;
  } else if (transactions.isError) {
    content = (
      <ErrorState
        message={describeError(transactions.error, t.errors)}
        onRetry={() => void transactions.refetch()}
      />
    );
  } else if (transactions.data.data.length === 0) {
    content = hasActiveFilters(filters) ? (
      <EmptyState
        title={t.transactions.emptyFilteredTitle}
        description={t.transactions.emptyFilteredDescription}
        action={<Button onClick={onClearFilters}>{t.transactions.clearFilters}</Button>}
      />
    ) : (
      <EmptyState
        title={t.transactions.emptyTitle}
        description={t.transactions.emptyDescription}
      />
    );
  } else {
    const { data, meta } = transactions.data;
    content = (
      <div
        aria-busy={transactions.isPlaceholderData}
        className={transactions.isPlaceholderData ? "opacity-60 transition-opacity" : ""}
      >
        <TransactionTable
          transactions={data}
          categoriesById={categoriesById}
          renderActions={renderActions}
        />
        <Pagination
          page={meta.page}
          pageSize={meta.pageSize}
          total={meta.total}
          onPageChange={(page) => onFiltersChange({ page })}
        />
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <TransactionFilterBar
        value={filters}
        categories={categories.data ?? []}
        onChange={onFiltersChange}
        onClear={onClearFilters}
      />
      {content}
    </section>
  );
}
