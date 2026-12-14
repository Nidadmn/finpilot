"use client";

import { Plus } from "lucide-react";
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
import { useI18n } from "@/i18n/i18n-provider";
import type { I18n } from "@/i18n/i18n-provider";
import { validationIssues } from "@/lib/api/api-error-body";
import { describeError } from "@/lib/api/describe-error";
import {
  daysBetween,
  toCalendarDate,
  type CalendarDate,
} from "@/lib/finance/calendar-date";
import { formatMoneyInput } from "@/lib/finance/format";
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

const TONE: Record<RecurringItem["status"], StatusTone | null> = {
  overdue: "critical",
  "due-soon": "warning",
  scheduled: "good",
  ended: null,
};

function whenDue(item: RecurringItem, today: CalendarDate, { t, f }: I18n): string {
  const text = t.recurring;
  if (item.nextDue === null) return text.ended;
  const days = daysBetween(today, item.nextDue);
  const relative =
    days === 0 ? text.today : days > 0 ? text.inDays(days) : text.daysOverdue(-days);
  return `${f.date(item.nextDue)} · ${relative}`;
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
  const i18n = useI18n();
  const { t, f, tm } = i18n;
  const text = t.recurring;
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
        onMessage(text.recorded(item.title, f.money(transaction.amount))),
      onError: (error) => {
        const issue = validationIssues(error)[0]?.message;
        onMessage(
          text.recordFailed(
            item.title,
            issue ? tm(issue) : describeError(error, t.errors),
          ),
        );
      },
    });
  }

  function confirmDelete() {
    const target = deleting;
    if (!target) return;
    setDeleting(null);
    remove.mutate(target.id, {
      onSuccess: () => onMessage(text.deleted(target.title)),
      onError: (error) => onMessage(text.deleteFailed(describeError(error, t.errors))),
    });
  }

  const addButton = (
    <Button variant="primary" onClick={openAdd}>
      <Plus aria-hidden />
      {text.add}
    </Button>
  );

  return (
    <div className="space-y-6">
      {list.isPending ? (
        <TableSkeleton rows={5} label={text.loading} />
      ) : list.isError ? (
        <ErrorState
          message={describeError(list.error, t.errors)}
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          title={text.emptyTitle}
          description={text.emptyDescription}
          action={addButton}
        />
      ) : (
        <>
          <Card className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-ink-3">
                {text.stillToPay(f.date(list.data.upcoming.through))}
              </p>
              <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
                {f.money(list.data.upcoming.expense)}
                <span className="ml-3 text-base font-normal text-ink-3">
                  {text.comingIn(f.money(list.data.upcoming.income))}
                </span>
              </p>
            </div>
            {addButton}
          </Card>

          <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-card">
            {/* Below sm the rows become stacked cards (CSS only), so phones never scroll sideways. */}
            <table className="w-full text-left text-sm max-sm:block">
              <caption className="sr-only">{text.caption}</caption>
              <thead className="border-b border-line bg-surface-2 text-xs font-medium text-ink-3 max-sm:hidden">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {text.payment}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {text.repeats}
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    {text.amount}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {text.next}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">{t.transactions.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line max-sm:block">
                {list.data.items.map((item) => {
                  const tone = TONE[item.status];
                  const payable = item.status === "overdue" || item.status === "due-soon";
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-surface-2/60 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-x-3 max-sm:gap-y-2 max-sm:px-4 max-sm:py-3"
                    >
                      <th
                        scope="row"
                        className="px-4 py-3 font-medium text-ink max-sm:min-w-0 max-sm:p-0"
                      >
                        {item.title}
                        <span className="block text-xs font-normal text-ink-3">
                          {categoriesById.get(item.categoryId)?.name ?? item.categoryId}
                        </span>
                      </th>
                      <td className="px-4 py-3 text-ink-2 max-sm:col-span-2 max-sm:p-0 max-sm:text-xs">
                        {describeSchedule(item.frequency, item.interval, text.schedule)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums max-sm:col-start-2 max-sm:row-start-1 max-sm:p-0 ${item.type === "INCOME" ? "text-brand-soft-ink" : "text-ink"}`}
                      >
                        {f.signedMoney(item.amount, item.type)}
                      </td>
                      <td className="px-4 py-3 max-sm:col-span-2 max-sm:p-0">
                        <div className="flex flex-col gap-1 max-sm:flex-row max-sm:flex-wrap max-sm:items-center max-sm:gap-2">
                          <span className="whitespace-nowrap text-ink-2">
                            {whenDue(item, list.data.today, i18n)}
                          </span>
                          {tone && item.status !== "ended" && (
                            <StatusBadge tone={tone} label={text.status[item.status]} />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 max-sm:col-span-2 max-sm:-ml-2 max-sm:p-0">
                        <div className="flex justify-end gap-1 max-sm:flex-wrap max-sm:justify-start">
                          {payable && (
                            <Button
                              size="sm"
                              aria-label={text.recordPaymentFor(item.title)}
                              disabled={pay.isPending}
                              onClick={() => recordPayment(item)}
                            >
                              {text.recordPayment}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={text.editLabel(item.title)}
                            onClick={() =>
                              setEditing({ rule: item, defaults: toFormInput(item) })
                            }
                          >
                            {t.common.edit}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={text.deleteLabel(item.title)}
                            className="text-danger! hover:bg-danger-soft"
                            onClick={() => setDeleting(item)}
                          >
                            {t.common.delete}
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
        title={editing?.rule ? text.editTitle : text.add}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <RecurringForm
            categories={categories.data ?? []}
            defaultValues={editing.defaults}
            submitLabel={editing.rule ? t.common.saveChanges : text.add}
            onCancel={() => setEditing(null)}
            onSubmit={async (values) => {
              const saved = editing.rule
                ? await update.mutateAsync({ id: editing.rule.id, input: values })
                : await create.mutateAsync(values);
              setEditing(null);
              onMessage(editing.rule ? text.saved(saved.title) : text.added(saved.title));
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={text.deleteTitle}
        description={deleting ? text.deleteDescription(deleting.title) : ""}
        confirmLabel={t.common.delete}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
