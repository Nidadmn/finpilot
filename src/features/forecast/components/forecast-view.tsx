"use client";

import { useState, type ReactNode } from "react";
import { Card, ErrorState, TableSkeleton } from "@/components/ui/states";
import { StatusBadge } from "@/components/ui/status";
import { useI18n } from "@/i18n/i18n-provider";
import { describeError } from "@/lib/api/describe-error";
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
      <p className="text-sm font-medium text-ink-3">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular-nums">
        {value}
      </p>
      {note && <div className="mt-1.5 text-xs text-ink-3">{note}</div>}
    </Card>
  );
}

function Assumptions({ forecast }: { forecast: ForecastData }) {
  const { t, f } = useI18n();
  const text = t.forecast.assumptions;
  const a = forecast.assumptions;
  const perDay = (x: number) => f.money(Math.round(x));
  return (
    <ul className="list-disc space-y-2 pl-5 text-sm text-ink-2 marker:text-ink-3">
      <li>
        {text.average(
          a.historyDays,
          perDay(a.variableExpensePerDay),
          perDay(a.variableIncomePerDay),
        )}
      </li>
      <li>
        {text.recurring}
        {a.excludedRecurring > 0 && text.excluded(a.excludedRecurring)}
      </li>
      <li>{text.conservative(Math.round(a.conservativeBuffer * 100))}</li>
      {a.limitedHistory && <li className="font-medium text-ink">{text.limited}</li>}
    </ul>
  );
}

export function ForecastView() {
  const { t } = useI18n();
  const [days, setDays] = useState<ForecastHorizon>(90);
  const forecast = useForecast(days);

  return (
    <div className="space-y-6">
      <div
        role="group"
        aria-label={t.forecast.length}
        className="inline-flex rounded-lg border border-line bg-surface p-0.5 shadow-card"
      >
        {FORECAST_HORIZONS.map((h) => (
          <button
            key={h}
            type="button"
            aria-pressed={h === days}
            onClick={() => setDays(h)}
            className="h-8 rounded-md px-3 text-sm font-medium text-ink-3 transition-colors hover:text-ink aria-pressed:bg-surface-3 aria-pressed:text-ink"
          >
            {t.forecast.days(h)}
          </button>
        ))}
      </div>

      {forecast.isPending ? (
        <TableSkeleton rows={4} label={t.forecast.loading} />
      ) : forecast.isError ? (
        <ErrorState
          message={describeError(forecast.error, t.errors)}
          onRetry={() => void forecast.refetch()}
        />
      ) : (
        <ForecastBody forecast={forecast.data} busy={forecast.isPlaceholderData} />
      )}
    </div>
  );
}

function ForecastBody({ forecast, busy }: { forecast: ForecastData; busy: boolean }) {
  const { t, f } = useI18n();
  const text = t.forecast;
  const { base, conservative, horizonDays } = forecast;
  const negative = conservative.firstNegativeDate;
  return (
    <div aria-busy={busy} className={`space-y-6 ${busy ? "opacity-60" : ""}`}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label={text.today} value={f.money(forecast.startBalance)} />
        <Tile label={text.inDaysBase(horizonDays)} value={f.money(base.endBalance)} />
        <Tile
          label={text.inDaysConservative(horizonDays)}
          value={f.money(conservative.endBalance)}
        />
        <Tile
          label={text.lowest}
          value={f.money(conservative.lowestBalance)}
          note={
            <div className="space-y-1.5">
              <p>{text.on(f.date(conservative.lowestDate))}</p>
              {negative ? (
                <StatusBadge tone="critical" label={text.belowZero(f.date(negative))} />
              ) : (
                <StatusBadge tone="good" label={text.aboveZero} />
              )}
            </div>
          }
        />
      </div>

      <Card>
        <ForecastChart forecast={forecast} />
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 text-base font-semibold tracking-tight text-ink">
            {text.howTitle}
          </h3>
          <Assumptions forecast={forecast} />
        </Card>
        <Card>
          <h3 className="mb-4 text-base font-semibold tracking-tight text-ink">
            {text.eventsTitle}
          </h3>
          {forecast.events.length === 0 ? (
            <p className="text-sm text-ink-3">{text.noEvents}</p>
          ) : (
            <table className="w-full text-left text-sm tabular-nums">
              <caption className="sr-only">{text.eventsCaption}</caption>
              <thead className="text-xs text-ink-3">
                <tr>
                  <th scope="col" className="py-1.5 font-medium">
                    {text.date}
                  </th>
                  <th scope="col" className="py-1.5 font-medium">
                    {text.payment}
                  </th>
                  <th scope="col" className="py-1.5 text-right font-medium">
                    {text.amount}
                  </th>
                </tr>
              </thead>
              <tbody>
                {forecast.events.map((e, i) => (
                  <tr key={`${e.date}-${e.title}-${i}`} className="border-t border-line">
                    <td className="py-2 pr-4 whitespace-nowrap text-ink-3">
                      {f.date(e.date)}
                    </td>
                    <th
                      scope="row"
                      className="py-2 pr-4 font-normal break-words text-ink"
                    >
                      {e.title}
                      {e.overdue && (
                        <span className="ml-2 text-xs text-ink-3">
                          {text.overdueNote}
                        </span>
                      )}
                    </th>
                    <td
                      className={`py-2 text-right font-medium whitespace-nowrap ${e.amount > 0 ? "text-brand-soft-ink" : "text-ink"}`}
                    >
                      {f.signedMoney(e.amount, e.amount > 0 ? "INCOME" : "EXPENSE")}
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
