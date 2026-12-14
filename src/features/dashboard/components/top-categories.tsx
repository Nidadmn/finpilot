"use client";

import type { Category } from "@/features/categories/schemas/category.schema";
import { useI18n } from "@/i18n/i18n-provider";
import type { DashboardSummary } from "../schemas/dashboard-summary.schema";

/** Where the money went: one series, so no legend; every bar is labelled. */
export function TopCategories({
  items,
  categoriesById,
  limit = 5,
}: {
  items: DashboardSummary["expenseByCategory"];
  categoriesById: ReadonlyMap<string, Category>;
  limit?: number;
}) {
  const { t, f } = useI18n();
  if (items.length === 0) {
    return <p className="text-sm text-ink-3">{t.dashboard.noExpenses}</p>;
  }
  return (
    <ul className="space-y-4">
      {items.slice(0, limit).map((item) => (
        <li key={item.categoryId}>
          <div className="mb-1.5 flex justify-between gap-2 text-sm">
            <span className="font-medium text-ink">
              {categoriesById.get(item.categoryId)?.name ?? t.common.uncategorised}
            </span>
            <span className="tabular-nums text-ink-3">
              {f.money(item.amount)} · {f.percent(item.share)}
            </span>
          </div>
          <div className="h-2 rounded-full bg-surface-3" aria-hidden>
            <div
              className="h-2 rounded-full bg-[var(--series-2)]"
              style={{ width: `${Math.max(item.share * 100, 2)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
