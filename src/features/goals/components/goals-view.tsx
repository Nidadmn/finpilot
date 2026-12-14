"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import { useI18n } from "@/i18n/i18n-provider";
import { describeError } from "@/lib/api/describe-error";
import { toCalendarDate } from "@/lib/finance/calendar-date";
import { formatMoneyInput } from "@/lib/finance/format";
import {
  useContribute,
  useCreateGoal,
  useDeleteGoal,
  useGoals,
  useUpdateGoal,
} from "../hooks/use-goals";
import type { ContributionFormInput, Goal, GoalFormInput } from "../schemas/goal.schema";
import { ContributionForm } from "./contribution-form";
import { GoalCard } from "./goal-card";
import { GoalForm } from "./goal-form";

type Editing = { goal: Goal | null; defaults: GoalFormInput };
type Contributing = { goal: Goal; defaults: ContributionFormInput };

export function GoalsView({ onMessage }: { onMessage: (message: string) => void }) {
  const { t, f } = useI18n();
  const text = t.goals;
  const goals = useGoals();
  const create = useCreateGoal();
  const update = useUpdateGoal();
  const remove = useDeleteGoal();
  const contribute = useContribute();
  const [editing, setEditing] = useState<Editing | null>(null);
  const [contributing, setContributing] = useState<Contributing | null>(null);
  const [deleting, setDeleting] = useState<Goal | null>(null);

  const openAdd = () =>
    setEditing({ goal: null, defaults: { name: "", targetAmount: "", targetDate: "" } });

  function confirmDelete() {
    const target = deleting;
    if (!target) return;
    setDeleting(null);
    remove.mutate(target.id, {
      onSuccess: () => onMessage(text.deleted(target.name)),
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
      <div className="flex justify-end">
        {goals.isSuccess && goals.data.goals.length > 0 && addButton}
      </div>

      {goals.isPending ? (
        <TableSkeleton rows={3} label={text.loading} />
      ) : goals.isError ? (
        <ErrorState
          message={describeError(goals.error, t.errors)}
          onRetry={() => void goals.refetch()}
        />
      ) : goals.data.goals.length === 0 ? (
        <EmptyState
          title={text.emptyTitle}
          description={text.emptyDescription}
          action={addButton}
        />
      ) : (
        <ul aria-label={text.list} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {goals.data.goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              actions={
                <>
                  <Button
                    size="sm"
                    aria-label={text.addMoneyTo(goal.name)}
                    onClick={() =>
                      // "Today" is read when the user acts, never during render.
                      setContributing({
                        goal,
                        defaults: { amount: "", date: toCalendarDate(new Date()) },
                      })
                    }
                  >
                    <Plus aria-hidden />
                    {text.addMoney}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={text.editLabel(goal.name)}
                    onClick={() =>
                      setEditing({
                        goal,
                        defaults: {
                          name: goal.name,
                          targetAmount: formatMoneyInput(goal.targetAmount),
                          targetDate: goal.targetDate ?? "",
                        },
                      })
                    }
                  >
                    {t.common.edit}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={text.deleteLabel(goal.name)}
                    className="text-danger! hover:bg-danger-soft"
                    onClick={() => setDeleting(goal)}
                  >
                    {t.common.delete}
                  </Button>
                </>
              }
            />
          ))}
        </ul>
      )}

      <Modal
        open={editing !== null}
        title={editing?.goal ? text.editTitle : text.add}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <GoalForm
            defaultValues={editing.defaults}
            submitLabel={editing.goal ? t.common.saveChanges : text.add}
            onCancel={() => setEditing(null)}
            onSubmit={async (values) => {
              const saved = editing.goal
                ? await update.mutateAsync({ id: editing.goal.id, input: values })
                : await create.mutateAsync(values);
              setEditing(null);
              onMessage(editing.goal ? text.saved(saved.name) : text.added(saved.name));
            }}
          />
        )}
      </Modal>

      <Modal
        open={contributing !== null}
        title={contributing ? text.addMoneyTo(contributing.goal.name) : ""}
        onClose={() => setContributing(null)}
      >
        {contributing && (
          <ContributionForm
            defaultValues={contributing.defaults}
            onCancel={() => setContributing(null)}
            onSubmit={async (values) => {
              await contribute.mutateAsync({ id: contributing.goal.id, input: values });
              setContributing(null);
              onMessage(text.contributed(f.money(values.amount), contributing.goal.name));
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={text.deleteTitle}
        description={deleting ? text.deleteDescription(deleting.name) : ""}
        confirmLabel={t.common.delete}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
