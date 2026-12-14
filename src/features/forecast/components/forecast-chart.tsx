"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from "recharts";
import type { CalendarDate } from "@/lib/finance/calendar-date";
import {
  formatAxisMoney,
  formatCalendarDate,
  formatDayMonth,
  formatMoney,
} from "@/lib/finance/format";
import type { ForecastData } from "../schemas/forecast.schema";

/** Identity is color and dash pattern, so the two lines never depend on color alone. */
const SERIES = [
  { key: "base", label: "Base", color: "var(--series-1)", dash: undefined },
  { key: "conservative", label: "Conservative", color: "var(--series-2)", dash: "6 4" },
] as const;

function Swatch({ color, dash }: { color: string; dash?: string }) {
  return (
    <svg width="18" height="8" aria-hidden className="shrink-0">
      <line
        x1="1"
        x2="17"
        y1="4"
        y2="4"
        stroke={color}
        strokeWidth="2"
        strokeDasharray={dash}
        strokeLinecap="round"
      />
    </svg>
  );
}

function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs shadow-md dark:border-zinc-700 dark:bg-zinc-900">
      <p className="mb-1 font-medium">{formatCalendarDate(label as CalendarDate)}</p>
      {SERIES.map((s) => {
        const value = payload.find((p) => p.dataKey === s.key)?.value ?? 0;
        return (
          <p key={s.key} className="flex items-center gap-2 tabular-nums">
            <Swatch color={s.color} dash={s.dash} />
            <span className="text-zinc-500">{s.label}</span>
            <span className="ml-auto pl-3 font-medium">{formatMoney(Number(value))}</span>
          </p>
        );
      })}
    </div>
  );
}

/** About six evenly spaced date ticks, always including the last day. */
function ticksFor(points: ForecastData["points"]): string[] {
  const step = Math.max(Math.round(points.length / 6), 1);
  const ticks = points.filter((_, i) => i % step === step - 1).map((p) => p.date);
  const last = points.at(-1)?.date;
  if (last && ticks.at(-1) !== last) ticks.push(last);
  return ticks;
}

/**
 * Projected balance per day, both scenarios on one axis. A zero line appears
 * only when a scenario dips below it. The full series is in the table view.
 */
export function ForecastChart({ forecast }: { forecast: ForecastData }) {
  const { points } = forecast;
  const dipsBelowZero = points.some((p) => p.conservative < 0 || p.base < 0);

  return (
    <figure className="viz-root">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-4">
        <figcaption className="text-sm font-medium">Projected balance</figcaption>
        <ul
          className="flex gap-4 text-xs text-zinc-600 dark:text-zinc-400"
          aria-label="Legend"
        >
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <Swatch color={s.color} dash={s.dash} />
              {s.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="h-72" aria-hidden>
        <LineChart
          responsive
          style={{ width: "100%", height: "100%" }}
          data={points}
          margin={{ left: 0, right: 8, top: 4 }}
        >
          <CartesianGrid vertical={false} stroke="var(--viz-grid)" />
          <XAxis
            dataKey="date"
            ticks={ticksFor(points)}
            tickFormatter={(d: CalendarDate) => formatDayMonth(d)}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--viz-axis)", fontSize: 12 }}
          />
          <YAxis
            tickFormatter={formatAxisMoney}
            tickLine={false}
            axisLine={false}
            width={60}
            tick={{ fill: "var(--viz-axis)", fontSize: 12 }}
          />
          {dipsBelowZero && (
            <ReferenceLine y={0} stroke="var(--viz-axis)" strokeWidth={1} />
          )}
          <Tooltip
            content={ChartTooltip}
            cursor={{ stroke: "var(--viz-axis)", strokeWidth: 1 }}
          />
          {SERIES.map((s) => (
            <Line
              key={s.key}
              type="stepAfter"
              dataKey={s.key}
              name={s.label}
              stroke={s.color}
              strokeWidth={2}
              strokeDasharray={s.dash}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--viz-surface)" }}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </div>

      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-zinc-600 dark:text-zinc-400">
          Show data table
        </summary>
        <div className="max-h-72 overflow-y-auto">
          <table className="mt-2 w-full text-left tabular-nums">
            <caption className="sr-only">Projected balance per day</caption>
            <thead className="sticky top-0 bg-white text-xs text-zinc-500 dark:bg-zinc-900">
              <tr>
                <th scope="col" className="py-1 font-medium">
                  Date
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Base
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Conservative
                </th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr
                  key={p.date}
                  className="border-t border-zinc-100 dark:border-zinc-800"
                >
                  <th scope="row" className="py-1 font-normal">
                    {formatCalendarDate(p.date)}
                  </th>
                  <td className="py-1 text-right">{formatMoney(p.base)}</td>
                  <td className="py-1 text-right">{formatMoney(p.conservative)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
