"use client";

import { ErrorState, TableSkeleton } from "@/components/ui/states";
import { describeError } from "@/lib/api/describe-error";
import { formatCalendarDate } from "@/lib/finance/format";
import { useHealth } from "../hooks/use-health";
import type { HealthComponentData } from "../schemas/health.schema";
import { COMPONENT_LABEL, describeComponent } from "../utils/describe-component";

const BAND_LABEL = {
  excellent: "Excellent",
  good: "Good",
  fair: "Fair",
  poor: "Needs work",
} as const;

function ComponentRow({ component }: { component: HealthComponentData }) {
  const label = COMPONENT_LABEL[component.key];
  const counted = component.score !== null;
  return (
    <li className={`space-y-1 py-2 ${counted ? "" : "text-zinc-500"}`}>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">
          {label}{" "}
          <span className="font-normal text-zinc-500">
            (
            {counted
              ? `${Math.round(component.effectiveWeight)}% of score`
              : "not counted"}
            )
          </span>
        </span>
        {counted && (
          <span className="tabular-nums">{Math.round(component.score ?? 0)}/100</span>
        )}
      </div>
      {counted && (
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(component.score ?? 0)}
          className="h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--series-1)_18%,transparent)]"
        >
          <div
            className="h-full rounded-full bg-(--series-1)"
            style={{ width: `${component.score}%` }}
          />
        </div>
      )}
      <p className="text-xs text-zinc-600 dark:text-zinc-400">
        {describeComponent(component)}
      </p>
    </li>
  );
}

/** The score, the band in words, and every part of the total explained. */
export function HealthScoreCard() {
  const report = useHealth();

  if (report.isPending)
    return <TableSkeleton rows={3} label="Loading financial health" />;
  if (report.isError) {
    return (
      <ErrorState
        message={describeError(report.error)}
        onRetry={() => void report.refetch()}
      />
    );
  }

  const { health, asOf } = report.data;
  return (
    <div className="viz-root space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">Financial health</h3>
        <span className="text-xs text-zinc-500">As of {formatCalendarDate(asOf)}</span>
      </div>

      {health.status === "scored" ? (
        <div>
          <p className="text-3xl font-semibold">
            {health.score}
            <span className="text-base font-normal text-zinc-500"> / 100</span>
          </p>
          <p className="text-sm font-medium">{BAND_LABEL[health.band]}</p>
          {health.biggestGap && (
            <p className="text-xs text-zinc-500">
              Most room to improve: {COMPONENT_LABEL[health.biggestGap]}.
            </p>
          )}
        </div>
      ) : (
        <div>
          <p className="font-medium">Not enough data yet</p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            A score needs at least {health.monthsNeeded} months of transactions; there{" "}
            {health.monthsOfData === 1 ? "is" : "are"} {health.monthsOfData} so far.
          </p>
        </div>
      )}

      <ul
        aria-label="Score breakdown"
        className="divide-y divide-zinc-200 dark:divide-zinc-800"
      >
        {health.components.map((c) => (
          <ComponentRow key={c.key} component={c} />
        ))}
      </ul>
    </div>
  );
}
