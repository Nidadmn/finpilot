"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/ui/states";
import { describeError } from "@/lib/api/describe-error";
import { toCalendarDate } from "@/lib/finance/calendar-date";
import { formatMoney, formatMoneyInput } from "@/lib/finance/format";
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
      onSuccess: () => onMessage(`Deleted “${target.name}”.`),
      onError: (error) => onMessage(`Couldn't delete the goal: ${describeError(error)}`),
    });
  }

  const addButton = (
    <Button variant="primary" onClick={openAdd}>
      Add goal
    </Button>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        {goals.isSuccess && goals.data.goals.length > 0 && addButton}
      </div>

      {goals.isPending ? (
        <TableSkeleton rows={3} label="Loading goals" />
      ) : goals.isError ? (
        <ErrorState
          message={describeError(goals.error)}
          onRetry={() => void goals.refetch()}
        />
      ) : goals.data.goals.length === 0 ? (
        <EmptyState
          title="No savings goals yet"
          description="Name something you are saving for and see how much to put aside each month."
          action={addButton}
        />
      ) : (
        <ul aria-label="Goals" className="grid gap-4 md:grid-cols-2">
          {goals.data.goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              actions={
                <>
                  <Button
                    aria-label={`Add money to ${goal.name}`}
                    onClick={() =>
                      // "Today" is read when the user acts, never during render.
                      setContributing({
                        goal,
                        defaults: { amount: "", date: toCalendarDate(new Date()) },
                      })
                    }
                  >
                    Add money
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`Edit ${goal.name}`}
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
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={`Delete ${goal.name}`}
                    className="text-red-700 dark:text-red-400"
                    onClick={() => setDeleting(goal)}
                  >
                    Delete
                  </Button>
                </>
              }
            />
          ))}
        </ul>
      )}

      <Modal
        open={editing !== null}
        title={editing?.goal ? "Edit goal" : "Add goal"}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <GoalForm
            defaultValues={editing.defaults}
            submitLabel={editing.goal ? "Save changes" : "Add goal"}
            onCancel={() => setEditing(null)}
            onSubmit={async (values) => {
              const saved = editing.goal
                ? await update.mutateAsync({ id: editing.goal.id, input: values })
                : await create.mutateAsync(values);
              setEditing(null);
              onMessage(`${editing.goal ? "Saved" : "Added"} “${saved.name}”.`);
            }}
          />
        )}
      </Modal>

      <Modal
        open={contributing !== null}
        title={contributing ? `Add money to ${contributing.goal.name}` : ""}
        onClose={() => setContributing(null)}
      >
        {contributing && (
          <ContributionForm
            defaultValues={contributing.defaults}
            onCancel={() => setContributing(null)}
            onSubmit={async (values) => {
              await contribute.mutateAsync({ id: contributing.goal.id, input: values });
              setContributing(null);
              onMessage(
                `Added ${formatMoney(values.amount)} to “${contributing.goal.name}”.`,
              );
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete goal?"
        description={
          deleting
            ? `“${deleting.name}” and its saving history will be removed. This can't be undone.`
            : ""
        }
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
