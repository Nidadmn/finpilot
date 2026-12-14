"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui/states";
import { StatusBadge, statusColor } from "@/components/ui/status";
import { useI18n, type I18n } from "@/i18n/i18n-provider";
import type { GoalWithProgress } from "../schemas/goal.schema";
import { goalTone } from "./goal-status";

/** The one sentence that tells the user what to do next. */
function nextStep(goal: GoalWithProgress, { t, f }: I18n): string {
  const p = goal.progress;
  const text = t.goals.nextStep;
  switch (p.status) {
    case "completed":
      return text.completed;
    case "overdue":
      return text.overdue(f.money(p.remaining));
    case "no-deadline":
      return text.noDeadline(f.money(p.remaining));
    default:
      return text.perMonth(f.money(p.requiredPerMonth ?? 0));
  }
}

function schedule(goal: GoalWithProgress, { t, f }: I18n): string {
  const { targetDate, progress: p } = goal;
  const text = t.goals.schedule;
  if (!targetDate) return text.none;
  if (p.status === "overdue") return text.wasDue(f.date(targetDate));
  if (p.status === "completed" || p.monthsLeft === null) {
    return text.target(f.date(targetDate));
  }
  return text.due(f.date(targetDate), p.monthsLeft);
}

export function GoalCard({
  goal,
  actions,
}: {
  goal: GoalWithProgress;
  actions: ReactNode;
}) {
  const i18n = useI18n();
  const { t, f } = i18n;
  const p = goal.progress;
  const tone = goalTone[p.status];
  const label = p.status === "no-deadline" ? null : t.goals.status[p.status];
  const color = tone ? statusColor(tone) : "var(--series-1)";
  const amounts = t.goals.amounts(f.money(p.saved), f.money(p.target));
  return (
    <li>
      <Card className="viz-root flex h-full flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-semibold tracking-tight text-ink">{goal.name}</h3>
            <p className="mt-0.5 text-sm text-ink-3">{schedule(goal, i18n)}</p>
          </div>
          {tone && label && <StatusBadge tone={tone} label={label} />}
        </div>
        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <p className="text-xl font-semibold tracking-tight tabular-nums text-ink">
              {f.money(p.saved)}
            </p>
            <p className="text-sm text-ink-3 tabular-nums">
              {f.percent(p.ratio)} · {f.money(p.target)}
            </p>
          </div>
          <div
            role="meter"
            aria-label={t.goals.meterLabel(goal.name)}
            aria-valuemin={0}
            aria-valuemax={p.target}
            aria-valuenow={Math.min(p.saved, p.target)}
            aria-valuetext={`${amounts}, ${f.percent(p.ratio)}`}
            className="h-2 overflow-hidden rounded-full"
            style={{ backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)` }}
          >
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.min(p.ratio, 1) * 100}%`, backgroundColor: color }}
            />
          </div>
          <p className="sr-only">{amounts}</p>
        </div>
        <p className="text-sm text-ink-2">{nextStep(goal, i18n)}</p>
        {p.status === "behind" && p.expectedSaved !== null && (
          <p className="text-xs text-ink-3">
            {t.goals.steadyPace(f.money(p.expectedSaved))}
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-1 border-t border-line pt-4">
          {actions}
        </div>
      </Card>
    </li>
  );
}
