"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, ErrorState, TableSkeleton } from "@/components/ui/states";
import { useCategoriesById } from "@/features/categories/hooks/use-categories";
import { describeError } from "@/lib/api/describe-error";
import { addMonthsToKey, monthRange } from "@/lib/finance/calendar-date";
import { formatMonthKey } from "@/lib/finance/format";
import { useDashboardSummary } from "../hooks/use-dashboard-summary";
import { IncomeExpenseChart } from "./income-expense-chart";
import { SummaryCards } from "./summary-cards";
import { TopCategories } from "./top-categories";

export function DashboardView({
  month,
  onMonthChange,
}: {
  month: string;
  onMonthChange: (month: string) => void;
}) {
  const summary = useDashboardSummary(month);
  const categoriesById = useCategoriesById();
  const { start, end } = monthRange(month);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold" aria-live="polite">
          {formatMonthKey(month)}
        </h2>
        <div className="flex gap-2">
          <Button onClick={() => onMonthChange(addMonthsToKey(month, -1))}>
            Previous month
          </Button>
          <Button onClick={() => onMonthChange(addMonthsToKey(month, 1))}>
            Next month
          </Button>
        </div>
      </div>

      {summary.isPending ? (
        <TableSkeleton rows={3} label="Loading summary" />
      ) : summary.isError ? (
        <ErrorState
          message={describeError(summary.error)}
          onRetry={() => void summary.refetch()}
        />
      ) : (
        <div
          aria-busy={summary.isPlaceholderData}
          className={`space-y-6 ${summary.isPlaceholderData ? "opacity-60" : ""}`}
        >
          <SummaryCards summary={summary.data} />
          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
            <Card>
              <IncomeExpenseChart trend={summary.data.trend} />
            </Card>
            <Card className="viz-root">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-medium">Top spending</h3>
                <Link
                  href={`/transactions?type=EXPENSE&startDate=${start}&endDate=${end}`}
                  className="text-xs font-medium text-emerald-700 underline dark:text-emerald-400"
                >
                  See all
                </Link>
              </div>
              <TopCategories
                items={summary.data.expenseByCategory}
                categoriesById={categoriesById}
              />
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
