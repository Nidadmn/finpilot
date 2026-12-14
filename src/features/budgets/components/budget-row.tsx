"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { StatusBadge, statusColor } from "@/components/ui/status";
import { monthRange } from "@/lib/finance/calendar-date";
import { useI18n } from "@/i18n/i18n-provider";
import type { BudgetWithUsage } from "../schemas/budget.schema";
import { budgetTone } from "./budget-status";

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
  const { t, f, href } = useI18n();
  const text = t.budgets;
  const { usage } = budget;
  const tone = budgetTone[usage.status];
  const label = text.status[usage.status];
  const color = statusColor(tone);
  const { start, end } = monthRange(month);
  const amounts = text.amounts(f.money(usage.spent), f.money(usage.limit));

  return (
    <li className="space-y-2 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex items-center gap-3">
          <Link
            href={href(
              `/transactions?type=EXPENSE&categoryId=${budget.categoryId}&startDate=${start}&endDate=${end}`,
            )}
            className="font-medium text-ink hover:underline"
          >
            {name}
          </Link>
          <StatusBadge tone={tone} label={label} />
        </div>
        {actions}
      </div>
      <div
        role="meter"
        aria-label={text.meterLabel(name)}
        aria-valuemin={0}
        aria-valuemax={usage.limit}
        aria-valuenow={Math.min(usage.spent, usage.limit)}
        aria-valuetext={`${amounts}, ${f.percent(usage.ratio)}`}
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
      <div className="flex flex-wrap justify-between gap-x-4 text-sm text-ink-2 tabular-nums">
        <span>
          {amounts} <span className="text-ink-3">({f.percent(usage.ratio)})</span>
        </span>
        <span>
          {usage.remaining >= 0
            ? text.left(f.money(usage.remaining))
            : text.over(f.money(-usage.remaining))}
        </span>
      </div>
    </li>
  );
}
