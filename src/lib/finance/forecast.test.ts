import { describe, expect, it } from "vitest";
import { parseCalendarDate as d } from "./calendar-date";
import {
  FORECAST,
  forecastCashFlow,
  type ForecastRecurring,
  type ForecastTransaction,
} from "./forecast";

const today = d("2026-11-14");

const tx = (
  date: string,
  type: "INCOME" | "EXPENSE",
  amount: number,
  extra: Partial<ForecastTransaction> = {},
): ForecastTransaction => ({ date: d(date), type, amount, categoryId: "x", ...extra });

const monthlyRule = (
  id: string,
  type: "INCOME" | "EXPENSE",
  amount: number,
  start: string,
  unpaidFrom: string,
): ForecastRecurring => ({
  id,
  title: id,
  type,
  amount,
  schedule: { startDate: d(start), frequency: "MONTHLY", interval: 1 },
  unpaidFrom: d(unpaidFrom),
});

/**
 * Ten days of history (5-14 Nov): ₺100 variable spending (₺10 a day), ₺50
 * irregular income (₺5 a day) and a ₺2.000 salary recorded from its
 * schedule. Rent of ₺500 was due on 10 Nov and is still unpaid.
 */
const scenario = {
  today,
  initialBalance: 100000,
  transactions: [
    tx("2026-11-05", "EXPENSE", 10000),
    tx("2026-11-06", "INCOME", 5000),
    tx("2026-11-05", "INCOME", 200000, { recurringId: "salary" }),
  ],
  recurring: [
    monthlyRule("salary", "INCOME", 200000, "2026-11-05", "2026-11-06"),
    monthlyRule("rent", "EXPENSE", 50000, "2026-11-10", "2026-11-10"),
  ],
  horizonDays: 30,
};

const at = (forecast: ReturnType<typeof forecastCashFlow>, date: string) =>
  forecast.points.find((p) => p.date === date);

describe("forecastCashFlow", () => {
  const forecast = forecastCashFlow(scenario);

  it("starts from today's balance and projects one point per day", () => {
    expect(forecast.startBalance).toBe(100000 - 10000 + 5000 + 200000);
    expect(forecast.points).toHaveLength(30);
    expect(forecast.points[0]?.date).toBe("2026-11-15");
    expect(forecast.points.at(-1)?.date).toBe("2026-12-14");
  });

  it("averages only money no schedule already covers", () => {
    expect(forecast.assumptions).toEqual({
      historyDays: 10,
      limitedHistory: true,
      variableExpensePerDay: 1000,
      variableIncomePerDay: 500,
      conservativeBuffer: FORECAST.conservativeBuffer,
      excludedRecurring: 1,
    });
  });

  it("would count the salary twice if it were not linked to its schedule", () => {
    const unlinked = forecastCashFlow({
      ...scenario,
      transactions: scenario.transactions.map((t) => ({ ...t, recurringId: undefined })),
    });
    expect(unlinked.assumptions.variableIncomePerDay).toBe(20500);
    expect(unlinked.base.endBalance).toBeGreaterThan(forecast.base.endBalance);
  });

  it("lists known events, moving an overdue payment to tomorrow", () => {
    expect(forecast.events).toEqual([
      {
        date: "2026-11-15",
        title: "rent",
        amount: -50000,
        source: "recurring",
        overdue: true,
      },
      {
        date: "2026-12-05",
        title: "salary",
        amount: 200000,
        source: "recurring",
        overdue: false,
      },
      {
        date: "2026-12-10",
        title: "rent",
        amount: -50000,
        source: "recurring",
        overdue: false,
      },
    ]);
  });

  it("adds events on their day and the averages every day", () => {
    // Day 1: overdue rent, base -₺5 (income 5 - spending 10), conservative -₺11.
    expect(at(forecast, "2026-11-15")).toEqual({
      date: "2026-11-15",
      base: 295000 - 50000 - 500,
      conservative: 295000 - 50000 - 1100,
    });
    // Day 21: salary arrives.
    expect(at(forecast, "2026-12-05")).toEqual({
      date: "2026-12-05",
      base: 295000 + 150000 - 10500,
      conservative: 295000 + 150000 - 23100,
    });
    expect(at(forecast, "2026-12-14")).toEqual({
      date: "2026-12-14",
      base: 380000,
      conservative: 362000,
    });
  });

  it("summarizes each scenario: end, lowest point and when it happens", () => {
    expect(forecast.base).toEqual({
      endBalance: 380000,
      lowestBalance: 235000,
      lowestDate: "2026-12-04",
      firstNegativeDate: null,
    });
    expect(forecast.conservative).toMatchObject({
      lowestBalance: 223000,
      lowestDate: "2026-12-04",
    });
  });

  it("keeps the conservative scenario at or below the base one every day", () => {
    for (const point of forecast.points)
      expect(point.conservative).toBeLessThanOrEqual(point.base);
  });

  it("reports the first day the balance would go below zero", () => {
    const tight = forecastCashFlow({ ...scenario, initialBalance: -150000 });
    expect(tight.base.firstNegativeDate).toBe("2026-11-15");
    expect(tight.base.lowestBalance).toBeLessThan(0);
  });

  it("puts transactions dated in the future on their day, not into today's balance", () => {
    const withFuture = forecastCashFlow({
      ...scenario,
      transactions: [
        ...scenario.transactions,
        tx("2026-11-20", "EXPENSE", 70000, { title: "Flight" }),
      ],
    });
    expect(withFuture.startBalance).toBe(forecast.startBalance);
    expect(withFuture.events).toContainEqual({
      date: "2026-11-20",
      title: "Flight",
      amount: -70000,
      source: "scheduled",
      overdue: false,
    });
    expect(at(withFuture, "2026-11-20")!.base).toBe(
      at(forecast, "2026-11-20")!.base - 70000,
    );
  });

  it("rounds the running total once a day, so a third of a kuruş never drifts", () => {
    const result = forecastCashFlow({
      today,
      initialBalance: 0,
      transactions: [tx("2026-11-12", "EXPENSE", 1)], // 3 days of history: 1/3 kuruş a day
      recurring: [],
      horizonDays: 3,
    });
    // Starts at -1 (that kuruş was spent); after three days exactly one more.
    expect(result.startBalance).toBe(-1);
    expect(result.points.map((p) => p.base)).toEqual([-1, -2, -2]);
  });

  it("looks back at most 90 days", () => {
    const old = forecastCashFlow({
      ...scenario,
      transactions: [...scenario.transactions, tx("2026-01-01", "EXPENSE", 1)],
    });
    expect(old.assumptions).toMatchObject({ historyDays: 90, limitedHistory: false });
  });

  it("is flat apart from known events without any history", () => {
    const empty = forecastCashFlow({
      today,
      initialBalance: 1000,
      transactions: [],
      recurring: [],
      horizonDays: 5,
    });
    expect(empty.points.every((p) => p.base === 1000 && p.conservative === 1000)).toBe(
      true,
    );
    expect(empty.assumptions).toMatchObject({ historyDays: 0, limitedHistory: true });
  });

  it.each([0, -1, 1.5])("rejects a horizon of %s days", (horizonDays) => {
    expect(() => forecastCashFlow({ ...scenario, horizonDays })).toThrow(RangeError);
  });
});
