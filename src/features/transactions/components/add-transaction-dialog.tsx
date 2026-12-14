"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useI18n } from "@/i18n/i18n-provider";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { toCalendarDate } from "@/lib/finance/calendar-date";
import { useCreateTransaction } from "../hooks/use-transaction-mutations";
import type { Transaction, TransactionFormInput } from "../schemas/transaction.schema";
import { toCreateInput } from "../utils/form-mapping";
import { TransactionForm } from "./transaction-form";

export function AddTransactionDialog({
  onCreated,
}: {
  onCreated?: (transaction: Transaction) => void;
}) {
  const { t } = useI18n();
  const [defaults, setDefaults] = useState<TransactionFormInput | null>(null);
  const categories = useCategories();
  const create = useCreateTransaction();

  function open() {
    // "Today" is read when the user acts, never during render (prerendering).
    setDefaults({
      type: "EXPENSE",
      categoryId: "",
      title: "",
      note: "",
      amount: "",
      date: toCalendarDate(new Date()),
    });
  }

  return (
    <>
      <Button variant="primary" onClick={open}>
        <Plus aria-hidden />
        {t.transactions.add}
      </Button>
      <Modal
        open={defaults !== null}
        title={t.transactions.add}
        onClose={() => setDefaults(null)}
      >
        {defaults && (
          <TransactionForm
            categories={categories.data ?? []}
            defaultValues={defaults}
            submitLabel={t.transactions.add}
            onCancel={() => setDefaults(null)}
            onSubmit={async (values) => {
              const created = await create.mutateAsync(toCreateInput(values));
              setDefaults(null);
              onCreated?.(created);
            }}
          />
        )}
      </Modal>
    </>
  );
}
