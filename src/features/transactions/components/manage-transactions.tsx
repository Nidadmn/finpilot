"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { describeError } from "@/lib/api/describe-error";
import { formatCalendarDate } from "@/lib/finance/format";
import {
  useDeleteTransaction,
  useUpdateTransaction,
} from "../hooks/use-transaction-mutations";
import type { Transaction } from "../schemas/transaction.schema";
import { toCreateInput, toFormInput } from "../utils/form-mapping";
import type {
  TransactionFilters,
  TransactionFiltersPatch,
} from "../utils/transaction-filters";
import { TransactionForm } from "./transaction-form";
import { TransactionsView } from "./transactions-view";

/** The transaction list plus per-row Edit and Delete, with their dialogs. */
export function ManageTransactions({
  filters,
  onFiltersChange,
  onClearFilters,
  onMessage,
}: {
  filters: TransactionFilters;
  onFiltersChange: (patch: TransactionFiltersPatch) => void;
  onClearFilters: () => void;
  onMessage: (message: string) => void;
}) {
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const categories = useCategories();
  const update = useUpdateTransaction();
  const remove = useDeleteTransaction();

  function confirmDelete() {
    const target = deleting;
    if (!target) return;
    setDeleting(null);
    remove.mutate(target.id, {
      onSuccess: () => onMessage(`Deleted “${target.title}”.`),
      onError: (error) =>
        onMessage(
          `Couldn't delete “${target.title}”: ${describeError(error)} It has been restored.`,
        ),
    });
  }

  return (
    <>
      <TransactionsView
        filters={filters}
        onFiltersChange={onFiltersChange}
        onClearFilters={onClearFilters}
        renderActions={(t) => {
          const name = `${t.title}, ${formatCalendarDate(t.date)}`;
          return (
            <div className="flex justify-end gap-1">
              <Button
                variant="ghost"
                aria-label={`Edit ${name}`}
                onClick={() => setEditing(t)}
              >
                Edit
              </Button>
              <Button
                variant="ghost"
                aria-label={`Delete ${name}`}
                className="text-red-700 dark:text-red-400"
                onClick={() => setDeleting(t)}
              >
                Delete
              </Button>
            </div>
          );
        }}
      />

      <Modal
        open={editing !== null}
        title="Edit transaction"
        onClose={() => setEditing(null)}
      >
        {editing && (
          <TransactionForm
            categories={categories.data ?? []}
            defaultValues={toFormInput(editing)}
            submitLabel="Save changes"
            onCancel={() => setEditing(null)}
            onSubmit={async (values) => {
              const saved = await update.mutateAsync({
                id: editing.id,
                input: toCreateInput(values, editing.accountId),
              });
              setEditing(null);
              onMessage(`Saved “${saved.title}”.`);
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete transaction?"
        description={
          deleting
            ? `“${deleting.title}” from ${formatCalendarDate(deleting.date)} will be removed. This can't be undone.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
