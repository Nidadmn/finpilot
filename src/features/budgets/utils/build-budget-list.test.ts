import { describe, expect, it } from "vitest";
import { seedBudgets, seedTransactions } from "@/mocks/data/seed";
import { buildBudgetList } from "./build-budget-list";

describe("buildBudgetList", () => {
  const list = buildBudgetList(seedBudgets, seedTransactions, "2026-11");

  it("covers every state in the seed month, most used first", () => {
    expect(list.budgets.map((b) => [b.categoryId, b.usage.status])).toEqual([
      ["entertainment", "over"],
      ["rent", "reached"],
      ["food", "warning"],
      ["transport", "warning"],
      ["restaurants", "ok"],
    ]);
  });

  it("totals limits and spending of budgeted categories", () => {
    expect(list.total).toEqual({
      limit: 300000 + 150000 + 60000 + 1200000 + 50000,
      spent: 268025 + 98000 + 52000 + 1200000 + 79900,
    });
  });

  it("starts every budget from zero in a month without spending", () => {
    const empty = buildBudgetList(seedBudgets, seedTransactions, "2027-01");
    expect(empty.budgets.every((b) => b.usage.spent === 0)).toBe(true);
    expect(empty.total.spent).toBe(0);
  });

  it("returns an empty list when there are no budgets", () => {
    expect(buildBudgetList([], seedTransactions, "2026-11")).toEqual({
      month: "2026-11",
      budgets: [],
      total: { limit: 0, spent: 0 },
    });
  });
});
