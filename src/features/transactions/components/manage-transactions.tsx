"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { useI18n } from "@/i18n/i18n-provider";
import { describeError } from "@/lib/api/describe-error";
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
  const { t, f } = useI18n();
  const text = t.transactions;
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
      onSuccess: () => onMessage(text.deleted(target.title)),
      onError: (error) =>
        onMessage(text.deleteFailed(target.title, describeError(error, t.errors))),
    });
  }

  return (
    <>
      <TransactionsView
        filters={filters}
        onFiltersChange={onFiltersChange}
        onClearFilters={onClearFilters}
        renderActions={(row) => {
          const name = `${row.title}, ${f.date(row.date)}`;
          return (
            <div className="flex justify-end gap-1">
              <Button
                variant="ghost"
                size="sm"
                aria-label={text.editLabel(name)}
                onClick={() => setEditing(row)}
              >
                {t.common.edit}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={text.deleteLabel(name)}
                className="text-danger! hover:bg-danger-soft"
                onClick={() => setDeleting(row)}
              >
                {t.common.delete}
              </Button>
            </div>
          );
        }}
      />

      <Modal
        open={editing !== null}
        title={text.editTitle}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <TransactionForm
            categories={categories.data ?? []}
            defaultValues={toFormInput(editing)}
            submitLabel={t.common.saveChanges}
            onCancel={() => setEditing(null)}
            onSubmit={async (values) => {
              const saved = await update.mutateAsync({
                id: editing.id,
                input: toCreateInput(values, editing.accountId),
              });
              setEditing(null);
              onMessage(text.saved(saved.title));
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={text.deleteTitle}
        description={
          deleting ? text.deleteDescription(deleting.title, f.date(deleting.date)) : ""
        }
        confirmLabel={t.common.delete}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
