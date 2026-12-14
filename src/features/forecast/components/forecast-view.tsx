"use client";

import { useState, type ReactNode } from "react";
import { Card, ErrorState, TableSkeleton } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/status";
import { describeError } from "@/lib/api/describe-error";
import { formatCalendarDate, formatMoney } from "@/lib/finance/format";
import { useForecast } from "../hooks/use-forecast";
import {
  FORECAST_HORIZONS,
  type ForecastData,
  type ForecastHorizon,
} from "../schemas/forecast.schema";
import { ForecastChart } from "./forecast-chart";

function Tile({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: ReactNode;
}) {
  return (
    <Card>
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {note && <div className="mt-1 text-xs text-zinc-500">{note}</div>}
    </Card>
  );
}

function Assumptions({ forecast }: { forecast: ForecastData }) {
  const a = forecast.assumptions;
  const perDay = (x: number) => formatMoney(Math.round(x));
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-600 dark:text-zinc-400">
      <li>
        Everyday money is the average of the last {a.historyDays} days: about{" "}
        {perDay(a.variableExpensePerDay)} spent and {perDay(a.variableIncomePerDay)} of
        irregular income a day.
      </li>
      <li>
        Recurring payments are placed on their due dates.
        {a.excludedRecurring > 0 &&
          ` ${a.excludedRecurring} past transaction${a.excludedRecurring === 1 ? " was" : "s were"} recorded from them, so ${a.excludedRecurring === 1 ? "it is" : "they are"} left out of the average to avoid counting ${a.excludedRecurring === 1 ? "it" : "them"} twice.`}
      </li>
      <li>
        Conservative: no irregular income, and everyday spending{" "}
        {Math.round(a.conservativeBuffer * 100)}% higher.
      </li>
      {a.limitedHistory && (
        <li className="font-medium text-zinc-800 dark:text-zinc-200">
          With under four weeks of history, treat these averages as rough.
        </li>
      )}
    </ul>
  );
}

export function ForecastView() {
  const [days, setDays] = useState<ForecastHorizon>(90);
  const forecast = useForecast(days);

  return (
    <div className="space-y-6">
      <div role="group" aria-label="Forecast length" className="flex gap-2">
        {FORECAST_HORIZONS.map((h) => (
          <button
            key={h}
            type="button"
            aria-pressed={h === days}
            onClick={() => setDays(h)}
            className="rounded-lg border border-zinc-300 px-3 py-1.5 text-sm font-medium aria-pressed:border-emerald-600 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-800 dark:border-zinc-700 dark:aria-pressed:bg-emerald-950 dark:aria-pressed:text-emerald-200"
          >
            {h} days
          </button>
        ))}
      </div>

      {forecast.isPending ? (
        <TableSkeleton rows={4} label="Loading forecast" />
      ) : forecast.isError ? (
        <ErrorState
          message={describeError(forecast.error)}
          onRetry={() => void forecast.refetch()}
        />
      ) : (
        <ForecastBody forecast={forecast.data} busy={forecast.isPlaceholderData} />
      )}
    </div>
  );
}

function ForecastBody({ forecast, busy }: { forecast: ForecastData; busy: boolean }) {
  const { base, conservative, horizonDays } = forecast;
  const negative = conservative.firstNegativeDate;
  return (
    <div aria-busy={busy} className={`space-y-6 ${busy ? "opacity-60" : ""}`}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Today" value={formatMoney(forecast.startBalance)} />
        <Tile
          label={`In ${horizonDays} days (base)`}
          value={formatMoney(base.endBalance)}
        />
        <Tile
          label={`In ${horizonDays} days (conservative)`}
          value={formatMoney(conservative.endBalance)}
        />
        <Tile
          label="Lowest point (conservative)"
          value={formatMoney(conservative.lowestBalance)}
          note={
            <div className="space-y-1">
              <p>On {formatCalendarDate(conservative.lowestDate)}</p>
              {negative ? (
                <StatusBadge
                  tone="critical"
                  label={`Below zero from ${formatCalendarDate(negative)}`}
                />
              ) : (
                <StatusBadge tone="good" label="Stays above zero" />
              )}
            </div>
          }
        />
      </div>

      <Card>
        <ForecastChart forecast={forecast} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-sm font-medium">How this is worked out</h3>
          <Assumptions forecast={forecast} />
        </Card>
        <Card>
          <h3 className="mb-3 text-sm font-medium">Known payments ahead</h3>
          {forecast.events.length === 0 ? (
            <p className="text-sm text-zinc-500">Nothing scheduled in this period.</p>
          ) : (
            <table className="w-full text-left text-sm tabular-nums">
              <caption className="sr-only">Known payments in the forecast period</caption>
              <thead className="text-xs text-zinc-500">
                <tr>
                  <th scope="col" className="py-1 font-medium">
                    Date
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Payment
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {forecast.events.map((e, i) => (
                  <tr
                    key={`${e.date}-${e.title}-${i}`}
                    className="border-t border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="py-1.5 pr-4 whitespace-nowrap">
                      {formatCalendarDate(e.date)}
                    </td>
                    <th scope="row" className="py-1.5 pr-4 font-normal">
                      {e.title}
                      {e.overdue && (
                        <span className="ml-2 text-xs text-zinc-500">
                          (overdue, assumed paid now)
                        </span>
                      )}
                    </th>
                    <td className="py-1.5 text-right whitespace-nowrap">
                      {e.amount > 0 ? "+" : "−"}
                      {formatMoney(Math.abs(e.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  );
}
