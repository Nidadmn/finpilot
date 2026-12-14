"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import { formatMoney, formatMonthKey, formatShortMonth } from "@/lib/finance/format";
import type { MonthTotals } from "@/lib/finance/summary";

const compact = new Intl.NumberFormat("en-GB", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const axisMoney = (minor: number) => `₺${compact.format(minor / 100)}`;

const SERIES = [
  { key: "income", label: "Income", color: "var(--series-1)" },
  { key: "expense", label: "Expenses", color: "var(--series-2)" },
] as const;

function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-md dark:border-zinc-700 dark:bg-zinc-900">
      <p className="mb-1 font-medium">{formatMonthKey(String(label))}</p>
      {SERIES.map((s) => {
        const value = payload.find((p) => p.dataKey === s.key)?.value ?? 0;
        return (
          <p key={s.key} className="flex items-center gap-2 tabular-nums">
            <span
              aria-hidden
              className="size-2 rounded-sm"
              style={{ background: s.color }}
            />
            <span className="text-zinc-500">{s.label}</span>
            <span className="ml-auto font-medium">{formatMoney(Number(value))}</span>
          </p>
        );
      })}
    </div>
  );
}

/**
 * Income vs expenses per month. One axis (both series are kuruş), legend for
 * identity, tooltip per month, and a table view: the light-mode orange sits
 * below 3:1 contrast, so the numbers must be reachable without the chart.
 */
export function IncomeExpenseChart({ trend }: { trend: readonly MonthTotals[] }) {
  return (
    <figure className="viz-root">
      <div className="mb-3 flex items-center justify-between gap-4">
        <figcaption className="text-sm font-medium">Income vs expenses</figcaption>
        <ul
          className="flex gap-4 text-xs text-zinc-600 dark:text-zinc-400"
          aria-label="Legend"
        >
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 rounded-sm"
                style={{ background: s.color }}
              />
              {s.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="h-64" aria-hidden>
        <BarChart
          responsive
          style={{ width: "100%", height: "100%" }}
          data={[...trend]}
          barGap={2}
          barCategoryGap="28%"
          margin={{ left: 0, right: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
          <XAxis
            dataKey="month"
            tickFormatter={formatShortMonth}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--viz-axis)", fontSize: 12 }}
          />
          <YAxis
            tickFormatter={axisMoney}
            tickLine={false}
            axisLine={false}
            width={56}
            tick={{ fill: "var(--viz-axis)", fontSize: 12 }}
          />
          <Tooltip
            content={ChartTooltip}
            cursor={{ fill: "var(--viz-grid)", opacity: 0.5 }}
          />
          {SERIES.map((s) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.label}
              fill={s.color}
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">
          Show data table
        </summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <caption className="sr-only">Income and expenses per month</caption>
          <thead className="text-xs text-zinc-500">
            <tr>
              <th scope="col" className="py-1 font-medium">
                Month
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Income
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Expenses
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Net
              </th>
            </tr>
          </thead>
          <tbody>
            {trend.map((m) => (
              <tr key={m.month} className="border-t border-zinc-100 dark:border-zinc-800">
                <th scope="row" className="py-1 font-normal">
                  {formatMonthKey(m.month)}
                </th>
                <td className="py-1 text-right">{formatMoney(m.income)}</td>
                <td className="py-1 text-right">{formatMoney(m.expense)}</td>
                <td className="py-1 text-right">{formatMoney(m.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
