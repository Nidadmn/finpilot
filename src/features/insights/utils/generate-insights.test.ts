import { describe, expect, it } from "vitest";
import { buildBudgetList } from "@/features/budgets/utils/build-budget-list";
import { buildGoalList } from "@/features/goals/utils/build-goal-list";
import { buildRecurringList } from "@/features/recurring/utils/build-recurring-list";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import type { Flow } from "@/lib/finance/summary";
import {
  seedBudgets,
  seedGoals,
  seedRecurring,
  seedTransactions,
} from "@/mocks/data/seed";
import { generateInsights, type InsightInput } from "./generate-insights";

const today = d("2026-11-14");

function seedInput(month = "2026-11"): InsightInput {
  return {
    month,
    today,
    flows: seedTransactions,
    budgets: buildBudgetList(seedBudgets, seedTransactions, month).budgets,
    goals: buildGoalList(seedGoals, today).goals,
    recurring: buildRecurringList(seedRecurring, today).items,
  };
}

const empty = (month: string, flows: Flow[]): InsightInput => ({
  month,
  today,
  flows,
  budgets: [],
  goals: [],
  recurring: [],
});

const expense = (date: string, amount: number, categoryId = "food"): Flow => ({
  type: "EXPENSE",
  date: d(date),
  amount,
  categoryId,
});
const income = (date: string, amount: number): Flow => ({
  type: "INCOME",
  date: d(date),
  amount,
  categoryId: "salary",
});

const rules = (input: InsightInput) => generateInsights(input).map((i) => i.id);

describe("generateInsights on the seed data", () => {
  it("ranks critical first, then by money at stake", () => {
    expect(rules(seedInput())).toEqual([
      "budget-over:entertainment",
      "payment-overdue:rec_metro",
      "budget-limit:rent",
      "goal-behind:goal_holiday",
      "budget-limit:food",
      "budget-limit:transport",
      "spending-spike:entertainment",
      "payment-due-soon:rec_hosting",
      "savings-healthy",
    ]);
  });

  it("carries the numbers behind each finding", () => {
    const insights = generateInsights(seedInput());
    expect(insights.find((i) => i.id === "budget-over:entertainment")).toMatchObject({
      spent: 79900,
      limit: 50000,
      over: 29900,
    });
    expect(insights.find((i) => i.id === "spending-spike:entertainment")).toMatchObject({
      amount: 79900,
      average: 29900,
      months: 1,
    });
    expect(insights.find((i) => i.id === "goal-behind:goal_holiday")).toMatchObject({
      shortfall: 677655 - 350000,
      requiredPerMonth: 268750,
    });
    expect(insights.find((i) => i.id === "payment-due-soon:rec_hosting")).toMatchObject({
      days: 6,
    });
  });

  it("leaves goals and upcoming payments out of a past month", () => {
    const ids = rules({ ...seedInput("2026-10"), budgets: [] });
    expect(ids.some((id) => id.startsWith("goal-") || id.startsWith("payment-"))).toBe(
      false,
    );
  });
});

describe("generateInsights rules", () => {
  it("says there is nothing to look at in an empty month", () => {
    expect(generateInsights(empty("2026-11", []))).toEqual([
      { id: "no-activity", rule: "no-activity", severity: "info" },
    ]);
  });

  describe("spending spike", () => {
    const history = [expense("2026-08-10", 100000), expense("2026-10-10", 100000)];

    it.each([
      [150000, true], // exactly 1.5x and +₺500
      [149999, false],
    ])("%i against an average of 100000 is a spike: %s", (amount, spike) => {
      const ids = rules(empty("2026-11", [...history, expense("2026-11-10", amount)]));
      expect(ids.includes("spending-spike:food")).toBe(spike);
    });

    it("ignores a large ratio when the increase is small", () => {
      const flows = [expense("2026-10-10", 10000), expense("2026-11-10", 50000)];
      expect(rules(empty("2026-11", flows))).not.toContain("spending-spike:food");
    });

    it("averages only months with activity, so a new user is not flagged", () => {
      // August and October had activity, September none: the average is 100000.
      const flows = [...history, expense("2026-11-10", 140000)];
      expect(rules(empty("2026-11", flows))).not.toContain("spending-spike:food");
    });

    it("needs some history to compare against", () => {
      expect(rules(empty("2026-11", [expense("2026-11-10", 900000)]))).not.toContain(
        "spending-spike:food",
      );
    });
  });

  describe("month over month", () => {
    it.each([
      [120000, "spending-up"],
      [119999, null],
      [80000, "spending-down"],
      [80001, null],
    ])("%i after 100000 last month gives %s", (amount, expected) => {
      // Big enough sums to pass the ₺1.000 minimum: scale both by 10.
      const flows = [
        expense("2026-10-10", 1000000, "rent"),
        expense("2026-11-10", amount * 10, "rent"),
      ];
      const found = rules(empty("2026-11", flows)).filter((id) =>
        id.startsWith("spending-"),
      );
      expect(found.filter((id) => !id.startsWith("spending-spike"))).toEqual(
        expected ? [expected] : [],
      );
    });

    it("stays quiet about small absolute changes", () => {
      const flows = [expense("2026-10-10", 10000), expense("2026-11-10", 50000)];
      expect(rules(empty("2026-11", flows))).not.toContain("spending-up");
    });
  });

  describe("savings rate", () => {
    const month = (net: number) => [
      income("2026-11-01", 100000),
      expense("2026-11-02", 100000 - net),
    ];

    it.each([
      [9999, "savings-low"],
      [10000, null],
      [19999, null],
      [20000, "savings-healthy"],
      [-50000, "savings-low"],
    ])("keeping %i of 100000 gives %s", (net, expected) => {
      const found = rules(empty("2026-11", month(net))).filter((id) =>
        id.startsWith("savings"),
      );
      expect(found).toEqual(expected ? [expected] : []);
    });

    it("says nothing without income", () => {
      const found = rules(empty("2026-11", [expense("2026-11-02", 5000)]));
      expect(found.some((id) => id.startsWith("savings"))).toBe(false);
    });
  });
});
