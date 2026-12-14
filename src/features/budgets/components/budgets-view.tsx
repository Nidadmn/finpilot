"use client";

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
import { describeError } from "@/lib/api/describe-error";
import { formatMoney, formatMoneyInput } from "@/lib/finance/format";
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
      onSuccess: () => onMessage(`Deleted the ${nameOf(target.categoryId)} budget.`),
      onError: (error) =>
        onMessage(`Couldn't delete the budget: ${describeError(error)}`),
    });
  }

  const addButton = (
    <Button variant="primary" onClick={openAdd} disabled={!canAdd}>
      Add budget
    </Button>
  );

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} onMonthChange={onMonthChange} />

      {budgets.isPending ? (
        <TableSkeleton rows={4} label="Loading budgets" />
      ) : budgets.isError ? (
        <ErrorState
          message={describeError(budgets.error)}
          onRetry={() => void budgets.refetch()}
        />
      ) : budgets.data.budgets.length === 0 ? (
        <EmptyState
          title="No budgets yet"
          description="Set a monthly limit for a spending category to see how much is left."
          action={addButton}
        />
      ) : (
        <Card className="viz-root">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
            <div>
              <p className="text-sm text-zinc-500">Spent of all budgets</p>
              <p className="text-2xl font-semibold">
                {formatMoney(budgets.data.total.spent)}{" "}
                <span className="text-base font-normal text-zinc-500">
                  of {formatMoney(budgets.data.total.limit)}
                </span>
              </p>
            </div>
            {addButton}
          </div>
          <ul
            aria-busy={budgets.isPlaceholderData}
            aria-label="Budgets"
            className={`divide-y divide-zinc-200 dark:divide-zinc-800 ${budgets.isPlaceholderData ? "opacity-60" : ""}`}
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
                        aria-label={`Edit ${name} budget`}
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
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        aria-label={`Delete ${name} budget`}
                        className="text-red-700 dark:text-red-400"
                        onClick={() => setDeleting(budget)}
                      >
                        Delete
                      </Button>
                    </div>
                  }
                />
              );
            })}
          </ul>
          {!canAdd && (
            <p className="pt-2 text-xs text-zinc-500">
              Every expense category has a budget.
            </p>
          )}
        </Card>
      )}

      <Modal
        open={editing !== null}
        title={editing?.budget ? "Edit budget" : "Add budget"}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <BudgetForm
            categories={available(editing.budget?.categoryId)}
            defaultValues={editing.defaults}
            submitLabel={editing.budget ? "Save changes" : "Add budget"}
            onCancel={() => setEditing(null)}
            onSubmit={async (values) => {
              const saved = editing.budget
                ? await update.mutateAsync({ id: editing.budget.id, input: values })
                : await create.mutateAsync(values);
              setEditing(null);
              onMessage(
                `${editing.budget ? "Saved" : "Added"} the ${nameOf(saved.categoryId)} budget.`,
              );
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete budget?"
        description={
          deleting
            ? `The ${nameOf(deleting.categoryId)} budget will be removed. Its transactions stay.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
