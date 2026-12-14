"use client";

import Link from "next/link";
import { ErrorState, TableSkeleton } from "@/components/ui/states";
import { StatusBadge, type StatusTone } from "@/components/ui/status";
import { useCategoriesById } from "@/features/categories/hooks/use-categories";
import { describeError } from "@/lib/api/describe-error";
import { useInsights } from "../hooks/use-insights";
import type { InsightSeverity } from "../schemas/insight.schema";
import { describeInsight } from "../utils/describe-insight";

const SEVERITY: Record<InsightSeverity, { tone: StatusTone; label: string }> = {
  critical: { tone: "critical", label: "Needs attention" },
  warning: { tone: "warning", label: "Watch" },
  info: { tone: "info", label: "Heads up" },
  positive: { tone: "good", label: "Good news" },
};

/** The most important findings first; the rest stay one click away. */
export function InsightsPanel({ month, limit = 5 }: { month: string; limit?: number }) {
  const insights = useInsights(month);
  const categoriesById = useCategoriesById();
  const categoryName = (id: string) => categoriesById.get(id)?.name ?? id;

  if (insights.isPending) return <TableSkeleton rows={3} label="Loading insights" />;
  if (insights.isError) {
    return (
      <ErrorState
        message={describeError(insights.error)}
        onRetry={() => void insights.refetch()}
      />
    );
  }

  const all = insights.data.insights;
  const shown = all.slice(0, limit);
  return (
    <div>
      <ul aria-label="Insights" className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {shown.map((insight) => {
          const text = describeInsight(insight, { month, categoryName });
          const severity = SEVERITY[insight.severity];
          return (
            <li key={insight.id} className="flex flex-col gap-1 py-3 first:pt-0">
              <StatusBadge tone={severity.tone} label={severity.label} />
              <p className="font-medium">{text.title}</p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {text.detail}{" "}
                {text.link && (
                  <Link
                    href={text.link.href}
                    className="font-medium whitespace-nowrap text-emerald-700 underline dark:text-emerald-400"
                  >
                    {text.link.label}
                  </Link>
                )}
              </p>
            </li>
          );
        })}
      </ul>
      {all.length > shown.length && (
        <p className="pt-2 text-xs text-zinc-500">
          {all.length - shown.length} more, less urgent.
        </p>
      )}
    </div>
  );
}
