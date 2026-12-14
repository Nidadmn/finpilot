import { addDays, daysBetween, type CalendarDate } from "./calendar-date";
import { addMoney, type Money } from "./money";
import { occurrencesBetween, type Schedule } from "./recurrence";
import type { Flow } from "./summary";

export const FORECAST = {
  /** Days of history the variable averages look back on. */
  lookbackDays: 90,
  /** Below this much history the averages are flagged as rough. */
  minHistoryDays: 28,
  /** Extra share of variable spending in the conservative scenario. */
  conservativeBuffer: 0.1,
} as const;

export type ForecastTransaction = Flow & { title?: string; recurringId?: string };

export type ForecastRecurring = {
  id: string;
  title: string;
  type: Flow["type"];
  amount: Money;
  schedule: Schedule;
  /** First day an unpaid occurrence can fall on (the day after the last recorded one). */
  unpaidFrom: CalendarDate;
};

export type ForecastEvent = {
  date: CalendarDate;
  title: string;
  /** Signed: income positive, spending negative. */
  amount: Money;
  source: "recurring" | "scheduled";
  /** A recurring payment that was due before today, assumed to be paid tomorrow. */
  overdue: boolean;
};

export type ScenarioSummary = {
  endBalance: Money;
  lowestBalance: Money;
  lowestDate: CalendarDate;
  /** First day the balance would drop below zero, if it does. */
  firstNegativeDate: CalendarDate | null;
};

export type Forecast = {
  startDate: CalendarDate;
  startBalance: Money;
  horizonDays: number;
  /** End-of-day balance for each day after today, in both scenarios. */
  points: { date: CalendarDate; base: Money; conservative: Money }[];
  base: ScenarioSummary;
  conservative: ScenarioSummary;
  events: ForecastEvent[];
  assumptions: {
    historyDays: number;
    limitedHistory: boolean;
    /** Average per day, from transactions not tied to a recurring payment. */
    variableExpensePerDay: number;
    variableIncomePerDay: number;
    conservativeBuffer: number;
    /** History transactions left out because a schedule already projects them. */
    excludedRecurring: number;
  };
};

const signed = (type: Flow["type"], amount: Money) =>
  type === "INCOME" ? amount : -amount;

function summarize(
  points: Forecast["points"],
  key: "base" | "conservative",
): ScenarioSummary {
  let lowest = points[0]!;
  let firstNegativeDate: CalendarDate | null = null;
  for (const point of points) {
    if (point[key] < lowest[key]) lowest = point;
    if (firstNegativeDate === null && point[key] < 0) firstNegativeDate = point.date;
  }
  return {
    endBalance: points.at(-1)![key],
    lowestBalance: lowest[key],
    lowestDate: lowest.date,
    firstNegativeDate,
  };
}

/**
 * Projects the balance day by day from today. Known money (unpaid recurring
 * occurrences, transactions dated in the future) lands on its day; the rest
 * is the recent daily average of everything that is not already covered by
 * a schedule, so a salary is never counted both as a schedule and in the
 * average.
 *
 * Base: variable income and spending continue at their average.
 * Conservative: no irregular income, and variable spending runs 10% higher.
 */
export function forecastCashFlow(input: {
  today: CalendarDate;
  initialBalance: Money;
  transactions: readonly ForecastTransaction[];
  recurring: readonly ForecastRecurring[];
  horizonDays: number;
}): Forecast {
  const { today, initialBalance, transactions, recurring, horizonDays } = input;
  if (!Number.isInteger(horizonDays) || horizonDays < 1) {
    throw new RangeError("The forecast needs at least one day");
  }
  const end = addDays(today, horizonDays);
  const tomorrow = addDays(today, 1);

  const past = transactions.filter((t) => t.date <= today);
  const startBalance = past.reduce(
    (sum, t) => addMoney(sum, signed(t.type, t.amount)),
    initialBalance,
  );

  // Known events: what is scheduled, and what is already entered for later.
  const events: ForecastEvent[] = [];
  for (const rule of recurring) {
    for (const date of occurrencesBetween(rule.schedule, rule.unpaidFrom, end)) {
      const overdue = date <= today;
      events.push({
        date: overdue ? tomorrow : date,
        title: rule.title,
        amount: signed(rule.type, rule.amount),
        source: "recurring",
        overdue,
      });
    }
  }
  for (const t of transactions) {
    if (t.date > today && t.date <= end) {
      events.push({
        date: t.date,
        title: t.title ?? "Scheduled transaction",
        amount: signed(t.type, t.amount),
        source: "scheduled",
        overdue: false,
      });
    }
  }
  events.sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);

  // Variable averages over the history actually available, not the full window.
  const windowStart = addDays(today, -(FORECAST.lookbackDays - 1));
  const earliest = past.reduce<CalendarDate | null>(
    (min, t) => (min === null || t.date < min ? t.date : min),
    null,
  );
  const historyStart =
    earliest === null ? today : earliest > windowStart ? earliest : windowStart;
  const historyDays = earliest === null ? 0 : daysBetween(historyStart, today) + 1;
  const inWindow = past.filter((t) => t.date >= historyStart);
  const variable = inWindow.filter((t) => !t.recurringId);
  const sum = (type: Flow["type"]) =>
    variable.filter((t) => t.type === type).reduce((s, t) => addMoney(s, t.amount), 0);
  const expensePerDay = historyDays === 0 ? 0 : sum("EXPENSE") / historyDays;
  const incomePerDay = historyDays === 0 ? 0 : sum("INCOME") / historyDays;

  const points: Forecast["points"] = [];
  let known = 0;
  let next = 0;
  for (let day = 1; day <= horizonDays; day += 1) {
    const date = addDays(today, day);
    while (next < events.length && events[next]!.date <= date) {
      known = addMoney(known, events[next]!.amount);
      next += 1;
    }
    // Round the running total once per day, so rounding never accumulates.
    const baseDrift = Math.round(day * (incomePerDay - expensePerDay));
    const conservativeDrift = Math.round(
      -day * expensePerDay * (1 + FORECAST.conservativeBuffer),
    );
    points.push({
      date,
      base: startBalance + known + baseDrift,
      conservative: startBalance + known + conservativeDrift,
    });
  }

  return {
    startDate: today,
    startBalance,
    horizonDays,
    points,
    base: summarize(points, "base"),
    conservative: summarize(points, "conservative"),
    events,
    assumptions: {
      historyDays,
      limitedHistory: historyDays < FORECAST.minHistoryDays,
      variableExpensePerDay: expensePerDay,
      variableIncomePerDay: incomePerDay,
      conservativeBuffer: FORECAST.conservativeBuffer,
      excludedRecurring: inWindow.length - variable.length,
    },
  };
}
