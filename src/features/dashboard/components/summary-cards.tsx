"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  PiggyBank,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/states";
import { useI18n } from "@/i18n/i18n-provider";
import { addMonthsToKey } from "@/lib/finance/calendar-date";
import { percentChange, savingsRate } from "@/lib/finance/summary";
import type { DashboardSummary } from "../schemas/dashboard-summary.schema";

/** "+12% vs Oct" in words and sign, never colour alone. */
function Change({
  current,
  previous,
  month,
}: {
  current: number;
  previous: number;
  month: string;
}) {
  const { t, f } = useI18n();
  const change = percentChange(current, previous);
  const label = t.dashboard.vs(f.shortMonth(addMonthsToKey(month, -1)));
  return (
    <p className="mt-1.5 text-xs text-ink-3">
      {change === null
        ? t.dashboard.noData(label)
        : `${f.signedPercent(change)} ${label}`}
    </p>
  );
}

function Tile({
  label,
  value,
  icon: Icon,
  children,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  children?: React.ReactNode;
}) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-ink-3">{label}</p>
        <span className="grid size-8 place-items-center rounded-lg bg-surface-2 text-ink-3">
          <Icon aria-hidden className="size-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-ink tabular-nums">
        {value}
      </p>
      {children}
    </Card>
  );
}

export function SummaryCards({ summary }: { summary: DashboardSummary }) {
  const { t, f } = useI18n();
  const text = t.dashboard;
  const { totals, previousTotals, month } = summary;
  const rate = savingsRate(totals);
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Tile label={text.balance} value={f.money(summary.balance)} icon={Wallet}>
        <p className="mt-1.5 text-xs text-ink-3">{text.balanceNote}</p>
      </Tile>
      <Tile label={text.income} value={f.money(totals.income)} icon={ArrowUpRight}>
        <Change current={totals.income} previous={previousTotals.income} month={month} />
      </Tile>
      <Tile label={text.expenses} value={f.money(totals.expense)} icon={ArrowDownRight}>
        <Change
          current={totals.expense}
          previous={previousTotals.expense}
          month={month}
        />
      </Tile>
      <Tile label={text.net} value={f.money(totals.net)} icon={PiggyBank}>
        <p className="mt-1.5 text-xs text-ink-3">
          {rate === null ? text.noIncome : text.saved(f.percent(rate))}
        </p>
      </Tile>
    </div>
  );
}
