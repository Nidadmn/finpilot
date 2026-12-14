"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ErrorState, TableSkeleton } from "@/components/ui/states";
import { StatusBadge, type StatusTone } from "@/components/ui/status";
import { useCategoriesById } from "@/features/categories/hooks/use-categories";
import { useI18n } from "@/i18n/i18n-provider";
import { describeError } from "@/lib/api/describe-error";
import { useInsights } from "../hooks/use-insights";
import type { InsightSeverity } from "../schemas/insight.schema";
import { describeInsight } from "../utils/describe-insight";

const TONE: Record<InsightSeverity, StatusTone> = {
  critical: "critical",
  warning: "warning",
  info: "info",
  positive: "good",
};

/** The most important findings first; the rest stay one click away. */
export function InsightsPanel({ month, limit = 5 }: { month: string; limit?: number }) {
  const i18n = useI18n();
  const { t, href } = i18n;
  const insights = useInsights(month);
  const categoriesById = useCategoriesById();
  const categoryName = (id: string) => categoriesById.get(id)?.name ?? id;

  if (insights.isPending) {
    return <TableSkeleton rows={3} label={t.insights.loading} />;
  }
  if (insights.isError) {
    return (
      <ErrorState
        message={describeError(insights.error, t.errors)}
        onRetry={() => void insights.refetch()}
      />
    );
  }

  const all = insights.data.insights;
  const shown = all.slice(0, limit);
  return (
    <div>
      <ul aria-label={t.insights.list} className="divide-y divide-line">
        {shown.map((insight) => {
          const text = describeInsight(insight, { month, categoryName, i18n });
          return (
            <li
              key={insight.id}
              className="flex flex-col gap-1.5 py-4 first:pt-0 last:pb-0"
            >
              <StatusBadge
                tone={TONE[insight.severity]}
                label={t.insights.severity[insight.severity]}
              />
              <p className="font-medium text-ink">{text.title}</p>
              <p className="text-sm text-ink-2">
                {text.detail}{" "}
                {text.link && (
                  <Link
                    href={href(text.link.href)}
                    className="inline-flex items-center gap-0.5 font-medium whitespace-nowrap text-brand-soft-ink hover:underline"
                  >
                    {text.link.label}
                    <ArrowRight aria-hidden className="size-3.5" />
                  </Link>
                )}
              </p>
            </li>
          );
        })}
      </ul>
      {all.length > shown.length && (
        <p className="pt-3 text-xs text-ink-3">
          {t.insights.more(all.length - shown.length)}
        </p>
      )}
    </div>
  );
}
