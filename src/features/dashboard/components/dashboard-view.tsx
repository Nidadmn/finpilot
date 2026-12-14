"use client";

import Link from "next/link";
import { MonthSwitcher } from "@/components/ui/month-switcher";
import { Card, ErrorState, TableSkeleton } from "@/components/ui/states";
import { useCategoriesById } from "@/features/categories/hooks/use-categories";
import { HealthScoreCard } from "@/features/health/components/health-score-card";
import { InsightsPanel } from "@/features/insights/components/insights-panel";
import { useI18n } from "@/i18n/i18n-provider";
import { describeError } from "@/lib/api/describe-error";
import { monthRange } from "@/lib/finance/calendar-date";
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
  const { t, href } = useI18n();
  const summary = useDashboardSummary(month);
  const categoriesById = useCategoriesById();
  const { start, end } = monthRange(month);

  return (
    <div className="space-y-6">
      <MonthSwitcher month={month} onMonthChange={onMonthChange} />

      {summary.isPending ? (
        <TableSkeleton rows={3} label={t.dashboard.loading} />
      ) : summary.isError ? (
        <ErrorState
          message={describeError(summary.error, t.errors)}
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
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-base font-semibold tracking-tight text-ink">
                  {t.dashboard.topSpending}
                </h3>
                <Link
                  href={href(
                    `/transactions?type=EXPENSE&startDate=${start}&endDate=${end}`,
                  )}
                  className="text-xs font-medium text-brand-soft-ink hover:underline"
                >
                  {t.dashboard.seeAll}
                </Link>
              </div>
              <TopCategories
                items={summary.data.expenseByCategory}
                categoriesById={categoriesById}
              />
            </Card>
          </div>
          <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
            <Card>
              <h3 className="mb-4 text-base font-semibold tracking-tight text-ink">
                {t.dashboard.insights}
              </h3>
              <InsightsPanel month={month} />
            </Card>
            <Card>
              <HealthScoreCard />
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
