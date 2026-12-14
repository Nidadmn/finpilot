import { describe, expect, it } from "vitest";
import { seedTransactions } from "@/mocks/data/seed";
import { parseCalendarDate as d } from "./calendar-date";
import {
  calculateHealthScore,
  HEALTH,
  healthBand,
  type HealthScore,
} from "./health-score";
import type { Flow } from "./summary";

const flow = (type: Flow["type"], date: string, amount: number): Flow => ({
  type,
  date: d(date),
  amount,
  categoryId: type === "INCOME" ? "salary" : "food",
});

/** n months ending in November 2026, each with the given income and spending. */
function months(n: number, income: number, expense: number | number[]): Flow[] {
  return Array.from({ length: n }, (_, i) => {
    const month = String(11 - (n - 1) + i).padStart(2, "0");
    const spent = Array.isArray(expense) ? expense[i]! : expense;
    return [
      flow("INCOME", `2026-${month}-01`, income),
      flow("EXPENSE", `2026-${month}-05`, spent),
    ];
  }).flat();
}

const score = (patch: Partial<Parameters<typeof calculateHealthScore>[0]>) =>
  calculateHealthScore({
    month: "2026-11",
    flows: [],
    initialBalance: 0,
    budgets: [],
    recurring: [],
    ...patch,
  });

const component = (result: HealthScore, key: string) =>
  result.components.find((c) => c.key === key)!;

describe("calculateHealthScore", () => {
  it("scores the seed data and explains every part of the total", () => {
    const result = score({
      flows: seedTransactions,
      initialBalance: 4500000,
      budgets: [
        { over: true },
        { over: false },
        { over: false },
        { over: false },
        { over: false },
      ],
      recurring: [
        { overdue: true },
        { overdue: false },
        { overdue: false },
        { overdue: false },
        { overdue: false },
      ],
    });

    expect(result).toMatchObject({
      status: "scored",
      score: 88,
      band: "excellent",
      monthsOfData: 2,
    });
    expect(component(result, "savings")).toMatchObject({
      score: 100,
      effectiveWeight: (30 / 85) * 100,
    });
    expect(component(result, "emergency").measure).toBeCloseTo(4.968, 3);
    expect(component(result, "budgets")).toMatchObject({
      score: 80,
      counts: { good: 4, total: 5 },
    });
    expect(component(result, "bills")).toMatchObject({
      score: 80,
      counts: { good: 4, total: 5 },
    });
    expect(component(result, "stability")).toMatchObject({
      score: null,
      unavailable: "not-enough-history",
      effectiveWeight: 0,
      points: 0,
    });

    const points = result.components.reduce((sum, c) => sum + c.points, 0);
    expect(Math.round(points)).toBe(88);
    const weights = result.components.reduce((sum, c) => sum + c.effectiveWeight, 0);
    expect(weights).toBeCloseTo(100, 10);
  });

  it("names the component that costs the most points", () => {
    const result = score({ flows: seedTransactions, initialBalance: 4500000 });
    // Only savings (100) and emergency fund (83) count: the gap is the fund.
    expect(result).toMatchObject({ status: "scored", biggestGap: "emergency" });
  });

  describe("insufficient data", () => {
    it("gives no score with a single month of activity, and says what is needed", () => {
      expect(score({ flows: months(1, 100000, 50000) })).toMatchObject({
        status: "insufficient-data",
        monthsOfData: 1,
        monthsNeeded: HEALTH.minMonths,
      });
    });

    it("gives no score when what can be judged weighs too little", () => {
      // Spending but no income and no balance: only the emergency fund (25) counts.
      const result = score({
        flows: [flow("EXPENSE", "2026-10-05", 1000), flow("EXPENSE", "2026-11-05", 1000)],
      });
      expect(result.status).toBe("insufficient-data");
      expect(component(result, "savings").unavailable).toBe("no-income");
    });

    it("scores with exactly two months", () => {
      expect(
        score({ flows: months(2, 100000, 80000), initialBalance: 1000000 }).status,
      ).toBe("scored");
    });
  });

  describe("savings rate", () => {
    it.each([
      [20000, 100], // 20% of income kept: full marks
      [10000, 50],
      [0, 0],
      [-30000, 0], // spending more than earned never goes below zero
    ])("keeping %i of 100000 scores %i", (kept, expected) => {
      const result = score({ flows: months(2, 100000, 100000 - kept) });
      expect(component(result, "savings").score).toBeCloseTo(expected, 10);
    });
  });

  describe("emergency fund", () => {
    it.each([
      [600000, 100], // 6 months of 100000 spending
      [900000, 100], // more is still 100
      [300000, 50],
      [-500000, 0], // an overdrawn balance covers nothing
    ])("a balance of %i scores %i", (balance, expected) => {
      // Two months of income 100000 and spending 100000: the balance stays at its start.
      const result = score({ flows: months(2, 100000, 100000), initialBalance: balance });
      expect(component(result, "emergency").score).toBeCloseTo(expected, 10);
    });
  });

  describe("spending stability", () => {
    it("is perfect when every month costs the same", () => {
      const result = score({ flows: months(3, 200000, 100000) });
      expect(component(result, "stability")).toMatchObject({ score: 100, measure: 0 });
    });

    it("drops as spending swings, reaching zero at a 50% variation", () => {
      // 50000, 100000, 150000: mean 100000, deviation ~40825, cv ~0.408.
      const result = score({ flows: months(3, 200000, [50000, 100000, 150000]) });
      expect(component(result, "stability").score).toBeCloseTo(
        (1 - 0.40825 / 0.5) * 100,
        1,
      );
      const wild = score({ flows: months(3, 200000, [10000, 10000, 280000]) });
      expect(component(wild, "stability").score).toBe(0);
    });
  });

  it("leaves out budgets and bills when there are none, instead of scoring them zero", () => {
    const result = score({ flows: months(3, 100000, 80000), initialBalance: 600000 });
    expect(component(result, "budgets")).toMatchObject({
      unavailable: "no-budgets",
      points: 0,
    });
    expect(component(result, "bills")).toMatchObject({
      unavailable: "no-recurring",
      points: 0,
    });
    // Savings 100, emergency fund 100 (7.5 months), stability 100.
    expect(result).toMatchObject({ status: "scored", score: 100, biggestGap: null });
  });

  it.each([
    [100, "excellent"],
    [80, "excellent"],
    [79, "good"],
    [60, "good"],
    [59, "fair"],
    [40, "fair"],
    [39, "poor"],
    [0, "poor"],
  ])("a score of %i is %s", (value, band) => {
    expect(healthBand(value)).toBe(band);
  });
});
