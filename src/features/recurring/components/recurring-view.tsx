"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { Card, EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import { StatusBadge, type StatusTone } from "@/components/ui/status";
import {
  useCategories,
  useCategoriesById,
} from "@/features/categories/hooks/use-categories";
import { validationIssues } from "@/lib/api/api-error-body";
import { describeError } from "@/lib/api/describe-error";
import {
  daysBetween,
  toCalendarDate,
  type CalendarDate,
} from "@/lib/finance/calendar-date";
import {
  formatCalendarDate,
  formatMoney,
  formatMoneyInput,
  formatSignedMoney,
} from "@/lib/finance/format";
import {
  useCreateRecurring,
  useDeleteRecurring,
  usePayRecurring,
  useRecurring,
  useUpdateRecurring,
} from "../hooks/use-recurring";
import type {
  Recurring,
  RecurringFormInput,
  RecurringItem,
} from "../schemas/recurring.schema";
import { describeSchedule } from "./describe-schedule";
import { RecurringForm } from "./recurring-form";

const STATUS: Record<
  RecurringItem["status"],
  { tone: StatusTone; label: string } | null
> = {
  overdue: { tone: "critical", label: "Overdue" },
  "due-soon": { tone: "warning", label: "Due soon" },
  scheduled: { tone: "good", label: "Scheduled" },
  ended: null,
};

function whenDue(item: RecurringItem, today: CalendarDate): string {
  if (item.nextDue === null) return "Ended";
  const days = daysBetween(today, item.nextDue);
  const relative =
    days === 0
      ? "today"
      : days > 0
        ? `in ${days} day${days === 1 ? "" : "s"}`
        : `${-days} day${days === -1 ? "" : "s"} overdue`;
  return `${formatCalendarDate(item.nextDue)} · ${relative}`;
}

type Editing = { rule: Recurring | null; defaults: RecurringFormInput };

const toFormInput = (rule: Recurring): RecurringFormInput => ({
  type: rule.type,
  title: rule.title,
  amount: formatMoneyInput(rule.amount),
  categoryId: rule.categoryId,
  frequency: rule.frequency,
  interval: String(rule.interval),
  startDate: rule.startDate,
  endDate: rule.endDate ?? "",
});

export function RecurringView({ onMessage }: { onMessage: (message: string) => void }) {
  const list = useRecurring();
  const categories = useCategories();
  const categoriesById = useCategoriesById();
  const create = useCreateRecurring();
  const update = useUpdateRecurring();
  const remove = useDeleteRecurring();
  const pay = usePayRecurring();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<Recurring | null>(null);

  const openAdd = () =>
    setEditing({
      rule: null,
      defaults: {
        type: "EXPENSE",
        title: "",
        amount: "",
        categoryId: "",
        frequency: "MONTHLY",
        interval: "1",
        startDate: toCalendarDate(new Date()),
        endDate: "",
      },
    });

  function recordPayment(item: RecurringItem) {
    pay.mutate(item.id, {
      onSuccess: ({ transaction }) =>
        onMessage(
          `Recorded “${item.title}” (${formatMoney(transaction.amount)}) as a transaction.`,
        ),
      onError: (error) =>
        onMessage(
          `Couldn't record “${item.title}”: ${validationIssues(error)[0]?.message ?? describeError(error)}`,
        ),
    });
  }

  function confirmDelete() {
    const target = deleting;
    if (!target) return;
    setDeleting(null);
    remove.mutate(target.id, {
      onSuccess: () =>
        onMessage(`Deleted “${target.title}”. Its past transactions stay.`),
      onError: (error) => onMessage(`Couldn't delete: ${describeError(error)}`),
    });
  }

  const addButton = (
    <Button variant="primary" onClick={openAdd}>
      Add recurring payment
    </Button>
  );

  return (
    <div className="space-y-6">
      {list.isPending ? (
        <TableSkeleton rows={5} label="Loading recurring payments" />
      ) : list.isError ? (
        <ErrorState
          message={describeError(list.error)}
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title="No recurring payments"
          description="Add rent, salary or subscriptions to see what is coming up."
          action={addButton}
        />
      ) : (
        <>
          <Card className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-zinc-500">
                Still to pay through {formatCalendarDate(list.data.upcoming.through)}
              </p>
              <p className="text-2xl font-semibold">
                {formatMoney(list.data.upcoming.expense)}
                <span className="ml-3 text-base font-normal text-zinc-500">
                  and {formatMoney(list.data.upcoming.income)} coming in
                </span>
              </p>
            </div>
            {addButton}
          </Card>

          <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Recurring payments, the next due first
              </caption>
              <thead className="border-b border-zinc-200 text-xs text-zinc-500 uppercase dark:border-zinc-800">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Payment
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Repeats
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Amount
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Next
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {list.data.items.map((item) => {
                  const status = STATUS[item.status];
                  const payable = item.status === "overdue" || item.status === "due-soon";
                  return (
                    <tr key={item.id}>
                      <th scope="row" className="px-4 py-3 font-medium">
                        {item.title}
                        <span className="block text-xs font-normal text-zinc-500">
                          {categoriesById.get(item.categoryId)?.name ?? item.categoryId}
                        </span>
                      </th>
                      <td className="px-4 py-3">
                        {describeSchedule(item.frequency, item.interval)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatSignedMoney(item.amount, item.type)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <span>{whenDue(item, list.data.today)}</span>
                          {status && (
                            <StatusBadge tone={status.tone} label={status.label} />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {payable && (
                            <Button
                              aria-label={`Record payment for ${item.title}`}
                              disabled={pay.isPending}
                              onClick={() => recordPayment(item)}
                            >
                              Record payment
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            aria-label={`Edit ${item.title}`}
                            onClick={() =>
                              setEditing({ rule: item, defaults: toFormInput(item) })
                            }
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            aria-label={`Delete ${item.title}`}
                            className="text-red-700 dark:text-red-400"
                            onClick={() => setDeleting(item)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Modal
        open={editing !== null}
        title={editing?.rule ? "Edit recurring payment" : "Add recurring payment"}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <RecurringForm
            categories={categories.data ?? []}
            defaultValues={editing.defaults}
            submitLabel={editing.rule ? "Save changes" : "Add recurring payment"}
            onCancel={() => setEditing(null)}
            onSubmit={async (values) => {
              const saved = editing.rule
                ? await update.mutateAsync({ id: editing.rule.id, input: values })
                : await create.mutateAsync(values);
              setEditing(null);
              onMessage(`${editing.rule ? "Saved" : "Added"} “${saved.title}”.`);
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete recurring payment?"
        description={
          deleting
            ? `“${deleting.title}” will stop repeating. Transactions already recorded stay.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
