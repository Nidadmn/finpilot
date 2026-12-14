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
import Link from "next/link";
import { useI18n } from "@/i18n/i18n-provider";
import type { MonthTotals } from "@/lib/finance/summary";

const SERIES = [
  { key: "income", label: "income", color: "var(--series-1)" },
  { key: "expense", label: "expenses", color: "var(--series-2)" },
] as const;

function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  const { t, f } = useI18n();
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs text-ink shadow-pop">
      <p className="mb-1 font-medium first-letter:uppercase">
        {f.monthKey(String(label))}
      </p>
      {SERIES.map((s) => {
        const value = payload.find((p) => p.dataKey === s.key)?.value ?? 0;
        return (
          <p key={s.key} className="flex items-center gap-2 tabular-nums">
            <span
              aria-hidden
              className="size-2 rounded-sm"
              style={{ background: s.color }}
            />
            <span className="text-ink-3">{t.dashboard.chart[s.label]}</span>
            <span className="ml-auto font-medium tabular-nums">
              {f.money(Number(value))}
            </span>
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
  const { t, f, href } = useI18n();
  const text = t.dashboard.chart;
  // A chart of zeros only repeats "₺0" down the axis: say so in words instead.
  const empty = trend.every((m) => m.income === 0 && m.expense === 0);
  return (
    <figure className="viz-root">
      <div className="mb-5 flex items-center justify-between gap-4">
        <figcaption className="text-base font-semibold tracking-tight text-ink">
          {text.title}
        </figcaption>
        <ul className="flex gap-4 text-xs text-ink-2" aria-label={text.legend}>
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2.5 rounded-sm"
                style={{ background: s.color }}
              />
              {text[s.label]}
            </li>
          ))}
        </ul>
      </div>

      {empty ? (
        <div className="grid h-64 place-items-center rounded-xl border border-dashed border-line-strong text-center">
          <div className="space-y-2">
            <p className="text-sm text-ink-2">{text.empty}</p>
            <Link
              href={href("/transactions")}
              className="text-sm font-medium text-brand hover:underline"
            >
              {text.emptyAction}
            </Link>
          </div>
        </div>
      ) : (
        <>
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
                tickFormatter={f.shortMonth}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "var(--viz-axis)", fontSize: 12 }}
              />
              <YAxis
                tickFormatter={f.axisMoney}
                tickLine={false}
                axisLine={false}
                width={56}
                tick={{ fill: "var(--viz-axis)", fontSize: 12 }}
              />
              <Tooltip
                content={(props) => <ChartTooltip {...props} />}
                cursor={{ fill: "var(--viz-grid)", opacity: 0.5 }}
              />
              {SERIES.map((s) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={text[s.label]}
                  fill={s.color}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </div>

          <details className="mt-3 text-sm">
            <summary className="cursor-pointer text-ink-3 hover:text-ink">
              {text.table}
            </summary>
            <table className="mt-2 w-full text-left tabular-nums">
              <caption className="sr-only">{text.caption}</caption>
              <thead className="text-xs text-ink-3">
                <tr>
                  <th scope="col" className="py-1 font-medium">
                    {text.month}
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    {text.income}
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    {text.expenses}
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    {text.net}
                  </th>
                </tr>
              </thead>
              <tbody>
                {trend.map((m) => (
                  <tr key={m.month} className="border-t border-line">
                    <th scope="row" className="py-1 font-normal">
                      {f.monthKey(m.month)}
                    </th>
                    <td className="py-1 text-right">{f.money(m.income)}</td>
                    <td className="py-1 text-right">{f.money(m.expense)}</td>
                    <td className="py-1 text-right">{f.money(m.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </figure>
  );
}
