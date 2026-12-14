"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { MonthSwitcher } from "@/components/ui/month-switcher";
import { Card, EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import {
  useCategories,
  useCategoriesById,
} from "@/features/categories/hooks/use-categories";
import { useI18n } from "@/i18n/i18n-provider";
import { describeError } from "@/lib/api/describe-error";
import { formatMoneyInput } from "@/lib/finance/format";
import {
  useBudgets,
  useCreateBudget,
  useDeleteBudget,
  useUpdateBudget,
} from "../hooks/use-budgets";
import type { Budget, BudgetFormInput } from "../schemas/budget.schema";
import { BudgetForm } from "./budget-form";
import { BudgetRow } from "./budget-row";

type Editing = { budget: Budget | null; defaults: BudgetFormInput };

export function BudgetsView({
  month,
  onMonthChange,
  onMessage,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  onMessage: (message: string) => void;
}) {
  const { t, f } = useI18n();
  const text = t.budgets;
  const budgets = useBudgets(month);
  const categories = useCategories();
  const categoriesById = useCategoriesById();
  const create = useCreateBudget();
  const update = useUpdateBudget();
  const remove = useDeleteBudget();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);

  const nameOf = (categoryId: string) =>
    categoriesById.get(categoryId)?.name ?? categoryId;
  const taken = new Set(budgets.data?.budgets.map((b) => b.categoryId));
  const available = (keep?: string) =>
    (categories.data ?? []).filter(
      (c) => c.type === "EXPENSE" && (!taken.has(c.id) || c.id === keep),
    );
  const canAdd = budgets.isSuccess && available().length > 0;

  const openAdd = () =>
    setEditing({ budget: null, defaults: { categoryId: "", monthlyLimit: "" } });

  function confirmDelete() {
    const target = deleting;
    if (!target) return;
    setDeleting(null);
    remove.mutate(target.id, {
      onSuccess: () => onMessage(text.deleted(nameOf(target.categoryId))),
      onError: (error) => onMessage(text.deleteFailed(describeError(error, t.errors))),
    });
  }

  const addButton = (
    <Button variant="primary" onClick={openAdd} disabled={!canAdd}>
      <Plus aria-hidden />
      {text.add}
    </Button>
  );

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} onMonthChange={onMonthChange} />

      {budgets.isPending ? (
        <TableSkeleton rows={4} label={text.loading} />
      ) : budgets.isError ? (
        <ErrorState
          message={describeError(budgets.error, t.errors)}
          onRetry={() => void budgets.refetch()}
        />
      ) : budgets.data.budgets.length === 0 ? (
        <EmptyState
          title={text.emptyTitle}
          description={text.emptyDescription}
          action={addButton}
        />
      ) : (
        <Card className="viz-root">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
            <div>
              <p className="text-sm text-ink-3">{text.spentOfAll}</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
                {f.money(budgets.data.total.spent)}{" "}
                <span className="text-base font-normal text-ink-3">
                  {text.ofTotal(f.money(budgets.data.total.limit))}
                </span>
              </p>
            </div>
            {addButton}
          </div>
          <ul
            aria-busy={budgets.isPlaceholderData}
            aria-label={text.list}
            className={`divide-y divide-line ${budgets.isPlaceholderData ? "opacity-60" : ""}`}
          >
            {budgets.data.budgets.map((budget) => {
              const name = nameOf(budget.categoryId);
              return (
                <BudgetRow
                  key={budget.id}
                  budget={budget}
                  name={name}
                  month={month}
                  actions={
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={text.editLabel(name)}
                        onClick={() =>
                          setEditing({
                            budget,
                            defaults: {
                              categoryId: budget.categoryId,
                              monthlyLimit: formatMoneyInput(budget.monthlyLimit),
                            },
                          })
                        }
                      >
                        {t.common.edit}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={text.deleteLabel(name)}
                        className="text-danger! hover:bg-danger-soft"
                        onClick={() => setDeleting(budget)}
                      >
                        {t.common.delete}
                      </Button>
                    </div>
                  }
                />
              );
            })}
          </ul>
          {!canAdd && <p className="pt-2 text-xs text-ink-3">{text.allBudgeted}</p>}
        </Card>
      )}

      <Modal
        open={editing !== null}
        title={editing?.budget ? text.editTitle : text.add}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <BudgetForm
            categories={available(editing.budget?.categoryId)}
            defaultValues={editing.defaults}
            submitLabel={editing.budget ? t.common.saveChanges : text.add}
            onCancel={() => setEditing(null)}
            onSubmit={async (values) => {
              const saved = editing.budget
                ? await update.mutateAsync({ id: editing.budget.id, input: values })
                : await create.mutateAsync(values);
              setEditing(null);
              const name = nameOf(saved.categoryId);
              onMessage(editing.budget ? text.saved(name) : text.added(name));
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={text.deleteTitle}
        description={deleting ? text.deleteDescription(nameOf(deleting.categoryId)) : ""}
        confirmLabel={t.common.delete}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
