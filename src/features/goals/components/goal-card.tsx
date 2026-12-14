import type { ReactNode } from "react";
import { Card } from "@/components/ui/states";
import { StatusBadge, statusColor } from "@/components/ui/status";
import { formatCalendarDate, formatMoney } from "@/lib/finance/format";
import type { GoalWithProgress } from "../schemas/goal.schema";
import { goalStatus } from "./goal-status";

const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** The one sentence that tells the user what to do next. */
function nextStep(goal: GoalWithProgress): string {
  const p = goal.progress;
  switch (p.status) {
    case "completed":
      return "Goal reached.";
    case "overdue":
      return `${formatMoney(p.remaining)} still to save.`;
    case "no-deadline":
      return `${formatMoney(p.remaining)} to go. Add a target date to get a monthly plan.`;
    default:
      return `Save ${formatMoney(p.requiredPerMonth ?? 0)} a month to finish on time.`;
  }
}

function schedule(goal: GoalWithProgress): string | null {
  const { targetDate, progress: p } = goal;
  if (!targetDate) return "No deadline";
  if (p.status === "overdue") return `Was due ${formatCalendarDate(targetDate)}`;
  if (p.status === "completed" || p.monthsLeft === null) {
    return `Target date ${formatCalendarDate(targetDate)}`;
  }
  return `Due ${formatCalendarDate(targetDate)} · ${plural(p.monthsLeft, "month")} left`;
}

export function GoalCard({
  goal,
  actions,
}: {
  goal: GoalWithProgress;
  actions: ReactNode;
}) {
  const p = goal.progress;
  const status = goalStatus[p.status];
  const color = status ? statusColor(status.tone) : "var(--series-1)";
  const amounts = `${formatMoney(p.saved)} of ${formatMoney(p.target)}`;

  return (
    <li>
      <Card className="viz-root flex h-full flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">{goal.name}</h3>
            <p className="text-sm text-zinc-500">{schedule(goal)}</p>
          </div>
          {status && <StatusBadge tone={status.tone} label={status.label} />}
        </div>

        <div
          role="meter"
          aria-label={`${goal.name} saved`}
          aria-valuemin={0}
          aria-valuemax={p.target}
          aria-valuenow={Math.min(p.saved, p.target)}
          aria-valuetext={`${amounts}, ${percent(p.ratio)}`}
          className="h-2 overflow-hidden rounded-full"
          style={{ backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)` }}
        >
          <div
            className="h-full rounded-full"
            style={{ width: `${Math.min(p.ratio, 1) * 100}%`, backgroundColor: color }}
          />
        </div>

        <p className="text-sm tabular-nums">
          {amounts} <span className="text-zinc-500">({percent(p.ratio)})</span>
        </p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{nextStep(goal)}</p>
        {p.status === "behind" && p.expectedSaved !== null && (
          <p className="text-xs text-zinc-500">
            A steady pace would have {formatMoney(p.expectedSaved)} by now.
          </p>
        )}

        <div className="mt-auto flex flex-wrap gap-1 pt-2">{actions}</div>
      </Card>
    </li>
  );
}
