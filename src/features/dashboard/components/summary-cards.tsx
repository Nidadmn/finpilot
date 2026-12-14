import { Card } from "@/components/ui/states";
import { addMonthsToKey } from "@/lib/finance/calendar-date";
import { formatMoney, formatShortMonth } from "@/lib/finance/format";
import { percentChange, savingsRate } from "@/lib/finance/summary";
import type { DashboardSummary } from "../schemas/dashboard-summary.schema";

const percent = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 0,
  signDisplay: "exceptZero",
});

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
  const change = percentChange(current, previous);
  const label = `vs ${formatShortMonth(addMonthsToKey(month, -1))}`;
  return (
    <p className="mt-1 text-xs text-zinc-500">
      {change === null ? `No data ${label}` : `${percent.format(change)} ${label}`}
    </p>
  );
}

function Tile({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <Card>
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {children}
    </Card>
  );
}

export function SummaryCards({ summary }: { summary: DashboardSummary }) {
  const { totals, previousTotals, month } = summary;
  const rate = savingsRate(totals);
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Tile label="Balance" value={formatMoney(summary.balance)}>
        <p className="mt-1 text-xs text-zinc-500">At the end of the month</p>
      </Tile>
      <Tile label="Income" value={formatMoney(totals.income)}>
        <Change current={totals.income} previous={previousTotals.income} month={month} />
      </Tile>
      <Tile label="Expenses" value={formatMoney(totals.expense)}>
        <Change
          current={totals.expense}
          previous={previousTotals.expense}
          month={month}
        />
      </Tile>
      <Tile label="Net" value={formatMoney(totals.net)}>
        <p className="mt-1 text-xs text-zinc-500">
          {rate === null
            ? "No income this month"
            : `${percent.format(rate).replace("+", "")} of income saved`}
        </p>
      </Tile>
    </div>
  );
}
