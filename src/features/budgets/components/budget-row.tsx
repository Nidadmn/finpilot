import Link from "next/link";
import type { ReactNode } from "react";
import { StatusBadge, statusColor } from "@/components/ui/status";
import { monthRange } from "@/lib/finance/calendar-date";
import { formatMoney } from "@/lib/finance/format";
import type { BudgetWithUsage } from "../schemas/budget.schema";
import { budgetStatus } from "./budget-status";

const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;

/**
 * One budget: name, state (icon + label), a meter and the numbers behind it.
 * The meter fill carries the severity; its track is a light tint of the same
 * color so the state reads across the whole bar. Over the limit, the bar is
 * full and the overspend is stated in words.
 */
export function BudgetRow({
  budget,
  name,
  month,
  actions,
}: {
  budget: BudgetWithUsage;
  name: string;
  month: string;
  actions?: ReactNode;
}) {
  const { usage } = budget;
  const { tone, label } = budgetStatus[usage.status];
  const color = statusColor(tone);
  const { start, end } = monthRange(month);
  const amounts = `${formatMoney(usage.spent)} of ${formatMoney(usage.limit)}`;

  return (
    <li className="space-y-2 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-3">
          <Link
            href={`/transactions?type=EXPENSE&categoryId=${budget.categoryId}&startDate=${start}&endDate=${end}`}
            className="font-medium hover:underline"
          >
            {name}
          </Link>
          <StatusBadge tone={tone} label={label} />
        </div>
        {actions}
      </div>
      <div
        role="meter"
        aria-label={`${name} budget used`}
        aria-valuemin={0}
        aria-valuemax={usage.limit}
        aria-valuenow={Math.min(usage.spent, usage.limit)}
        aria-valuetext={`${amounts}, ${percent(usage.ratio)}`}
        className="h-2 overflow-hidden rounded-full"
        style={{ backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)` }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${Math.min(usage.ratio, 1) * 100}%`,
            backgroundColor: color,
          }}
        />
      </div>
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-zinc-600 tabular-nums dark:text-zinc-400">
        <span>
          {amounts} <span className="text-zinc-500">({percent(usage.ratio)})</span>
        </span>
        <span>
          {usage.remaining >= 0
            ? `${formatMoney(usage.remaining)} left`
            : `${formatMoney(-usage.remaining)} over`}
        </span>
      </div>
    </li>
  );
}
