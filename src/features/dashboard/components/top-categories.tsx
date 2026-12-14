import type { Category } from "@/features/categories/schemas/category.schema";
import { formatMoney } from "@/lib/finance/format";
import type { DashboardSummary } from "../schemas/dashboard-summary.schema";

const share = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 0,
});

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
  if (items.length === 0) {
    return <p className="text-sm text-zinc-500">No expenses this month.</p>;
  }
  return (
    <ul className="space-y-3">
      {items.slice(0, limit).map((item) => (
        <li key={item.categoryId}>
          <div className="mb-1 flex justify-between gap-2 text-sm">
            <span>{categoriesById.get(item.categoryId)?.name ?? "Uncategorised"}</span>
            <span className="tabular-nums text-zinc-600 dark:text-zinc-400">
              {formatMoney(item.amount)} · {share.format(item.share)}
            </span>
          </div>
          <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800" aria-hidden>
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
