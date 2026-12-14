"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n/i18n-provider";
import { addMonthsToKey } from "@/lib/finance/calendar-date";
import { Button } from "./button";

/** Month heading with Previous/Next. The heading is announced when it changes. */
export function MonthSwitcher({
  month,
  onMonthChange,
}: {
  month: string;
  onMonthChange: (month: string) => void;
}) {
  const { t, f } = useI18n();
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h2
        className="text-lg font-semibold tracking-tight text-ink first-letter:uppercase"
        aria-live="polite"
      >
        {f.monthKey(month)}
      </h2>
      <div className="flex items-center rounded-lg border border-line bg-surface p-0.5 shadow-card">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onMonthChange(addMonthsToKey(month, -1))}
        >
          <ChevronLeft aria-hidden />
          {t.common.previousMonth}
        </Button>
        <span aria-hidden className="h-4 w-px bg-line" />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onMonthChange(addMonthsToKey(month, 1))}
        >
          {t.common.nextMonth}
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </div>
  );
}
