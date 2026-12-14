import { describe, expect, it } from "vitest";
import { parseCalendarDate } from "./calendar-date";
import {
  balanceAsOf,
  expenseByCategory,
  monthlyTrend,
  percentChange,
  savingsRate,
  totals,
  totalsForMonth,
  type Flow,
} from "./summary";

const f = (
  date: string,
  type: Flow["type"],
  amount: number,
  categoryId = "food",
): Flow => ({
  date: parseCalendarDate(date),
  type,
  amount,
  categoryId,
});

const flows = [
  f("2026-10-01", "INCOME", 3500000, "salary"),
  f("2026-10-31", "EXPENSE", 100050, "food"),
  f("2026-11-01", "INCOME", 3500000, "salary"),
  f("2026-11-02", "EXPENSE", 1200000, "rent"),
  f("2026-11-04", "EXPENSE", 125000, "food"),
  f("2026-11-12", "EXPENSE", 143025, "food"),
];

describe("totals", () => {
  it("adds income and expense separately and nets them", () => {
    expect(totals(flows)).toEqual({ income: 7000000, expense: 1568075, net: 5431925 });
  });

  it("is all zeros for no transactions", () => {
    expect(totals([])).toEqual({ income: 0, expense: 0, net: 0 });
  });

  it("allows a negative net (overspending)", () => {
    expect(totals([f("2026-11-01", "EXPENSE", 500)]).net).toBe(-500);
  });
});

describe("totalsForMonth", () => {
  it("keeps month-end and month-start transactions in their own months", () => {
    expect(totalsForMonth(flows, "2026-10")).toEqual({
      income: 3500000,
      expense: 100050,
      net: 3399950,
    });
    expect(totalsForMonth(flows, "2026-11").income).toBe(3500000);
  });
});

describe("monthlyTrend", () => {
  it("lists months oldest first and fills empty months with zeros", () => {
    const trend = monthlyTrend(flows, "2026-12", 4);
    expect(trend.map((m) => m.month)).toEqual([
      "2026-09",
      "2026-10",
      "2026-11",
      "2026-12",
    ]);
    expect(trend[0]).toEqual({ month: "2026-09", income: 0, expense: 0, net: 0 });
    expect(trend[2]).toEqual({
      month: "2026-11",
      income: 3500000,
      expense: 1468025,
      net: 2031975,
    });
    expect(trend[3]?.net).toBe(0);
  });

  it("crosses a year boundary", () => {
    expect(monthlyTrend([], "2027-01", 3).map((m) => m.month)).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
  });
});

describe("balanceAsOf", () => {
  it("includes transactions on the day itself and nothing after", () => {
    const d = parseCalendarDate;
    expect(balanceAsOf(4500000, flows, d("2026-09-30"))).toBe(4500000);
    expect(balanceAsOf(4500000, flows, d("2026-10-31"))).toBe(4500000 + 3399950);
    expect(balanceAsOf(4500000, flows, d("2026-11-30"))).toBe(4500000 + 5431925);
  });
});

describe("percentChange", () => {
  it.each([
    [150, 100, 0.5],
    [50, 100, -0.5],
    [100, 100, 0],
    [-50, -100, 0.5],
  ])("%i vs %i is %d", (current, previous, expected) => {
    expect(percentChange(current, previous)).toBeCloseTo(expected);
  });

  it("is null when there is nothing to compare with", () => {
    expect(percentChange(100, 0)).toBeNull();
  });
});

describe("savingsRate", () => {
  it("is the share of income kept, null without income", () => {
    expect(savingsRate({ income: 1000, expense: 750, net: 250 })).toBe(0.25);
    expect(savingsRate({ income: 0, expense: 750, net: -750 })).toBeNull();
  });
});

describe("expenseByCategory", () => {
  it("sums expenses per category, largest first, with shares", () => {
    const result = expenseByCategory(flows, "2026-11");
    expect(result.map((c) => [c.categoryId, c.amount])).toEqual([
      ["rent", 1200000],
      ["food", 268025],
    ]);
    expect(result.reduce((s, c) => s + c.share, 0)).toBeCloseTo(1);
  });

  it("ignores income and other months", () => {
    expect(expenseByCategory(flows, "2026-10")).toEqual([
      { categoryId: "food", amount: 100050, share: 1 },
    ]);
  });

  it("is empty for a month without expenses", () => {
    expect(expenseByCategory(flows, "2026-12")).toEqual([]);
  });
});
