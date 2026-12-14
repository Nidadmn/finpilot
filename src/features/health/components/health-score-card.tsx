"use client";

import { ErrorState, TableSkeleton } from "@/components/ui/states";
import { StatusBadge, statusColor, type StatusTone } from "@/components/ui/status";
import { useI18n } from "@/i18n/i18n-provider";
import { describeError } from "@/lib/api/describe-error";
import type { HealthBand } from "@/lib/finance/health-score";
import { useHealth } from "../hooks/use-health";
import type { HealthComponentData } from "../schemas/health.schema";
import { describeComponent } from "../utils/describe-component";

const BAND_TONE: Record<HealthBand, StatusTone> = {
  excellent: "good",
  good: "good",
  fair: "warning",
  poor: "critical",
};

/** The score as a ring: one value, so no legend; the number is the label. */
function ScoreRing({ score, tone }: { score: number; tone: StatusTone }) {
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative grid size-22 shrink-0 place-items-center">
      <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          strokeWidth="7"
          stroke="var(--surface-3)"
        />
        <circle
          cx="40"
          cy="40"
          r={radius}
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          stroke={statusColor(tone)}
          strokeDasharray={`${(score / 100) * circumference} ${circumference}`}
        />
      </svg>
      <span className="text-2xl font-semibold tracking-tight tabular-nums text-ink">
        {score}
      </span>
    </div>
  );
}

function ComponentRow({ component }: { component: HealthComponentData }) {
  const i18n = useI18n();
  const text = i18n.t.health;
  const label = text.components[component.key];
  const counted = component.score !== null;
  return (
    <li className="space-y-1.5 py-3">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className={`font-medium ${counted ? "text-ink" : "text-ink-3"}`}>
          {label}{" "}
          <span className="font-normal text-ink-3">
            (
            {counted
              ? text.weight(Math.round(component.effectiveWeight))
              : text.notCounted}
            )
          </span>
        </span>
        {counted && (
          <span className="tabular-nums text-ink-2">
            {Math.round(component.score ?? 0)}/100
          </span>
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
      <p className="text-xs text-ink-3">{describeComponent(component, i18n)}</p>
    </li>
  );
}

/** The score, the band in words, and every part of the total explained. */
export function HealthScoreCard() {
  const { t, f } = useI18n();
  const text = t.health;
  const report = useHealth();

  if (report.isPending) return <TableSkeleton rows={3} label={text.loading} />;
  if (report.isError) {
    return (
      <ErrorState
        message={describeError(report.error, t.errors)}
        onRetry={() => void report.refetch()}
      />
    );
  }

  const { health, asOf } = report.data;
  return (
    <div className="viz-root">
      <div className="mb-4 flex items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold tracking-tight text-ink">{text.title}</h3>
        <span className="text-xs text-ink-3">{text.asOf(f.date(asOf))}</span>
      </div>

      {health.status === "scored" ? (
        <div className="flex items-center gap-4">
          <ScoreRing score={health.score} tone={BAND_TONE[health.band]} />
          <div className="space-y-1.5">
            <p className="sr-only">{health.score} / 100</p>
            <StatusBadge tone={BAND_TONE[health.band]} label={text.band[health.band]} />
            {health.biggestGap && (
              <p className="text-xs text-ink-3">
                {text.biggestGap(text.components[health.biggestGap])}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div>
          <p className="font-medium text-ink">{text.notEnoughTitle}</p>
          <p className="text-sm text-ink-2">
            {text.notEnough(health.monthsNeeded, health.monthsOfData)}
          </p>
        </div>
      )}

      <ul
        aria-label={text.breakdown}
        className="mt-4 divide-y divide-line border-t border-line"
      >
        {health.components.map((c) => (
          <ComponentRow key={c.key} component={c} />
        ))}
      </ul>
    </div>
  );
}
