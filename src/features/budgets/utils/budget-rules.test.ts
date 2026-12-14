import { describe, expect, it } from "vitest";
import { seedBudgets, seedCategories } from "@/mocks/data/seed";
import { budgetIssues } from "./budget-rules";

const context = { categories: seedCategories, budgets: seedBudgets };

describe("budgetIssues", () => {
  it("accepts an expense category without a budget", () => {
    const budgets = seedBudgets.filter((b) => b.categoryId !== "food");
    expect(
      budgetIssues({ categoryId: "food", monthlyLimit: 1000 }, { ...context, budgets }),
    ).toEqual([]);
  });

  it("rejects an unknown category", () => {
    expect(budgetIssues({ categoryId: "nope", monthlyLimit: 1000 }, context)).toEqual([
      { path: "categoryId", message: "Category does not exist" },
    ]);
  });

  it("rejects an income category", () => {
    expect(budgetIssues({ categoryId: "salary", monthlyLimit: 1000 }, context)).toEqual([
      { path: "categoryId", message: "Budgets are for expense categories" },
    ]);
  });

  it("rejects a second budget for the same category", () => {
    expect(budgetIssues({ categoryId: "food", monthlyLimit: 1000 }, context)).toEqual([
      { path: "categoryId", message: "Groceries already has a budget" },
    ]);
  });

  it("lets a budget keep its own category when edited", () => {
    expect(
      budgetIssues(
        { categoryId: "food", monthlyLimit: 5000 },
        { ...context, ignoreId: "bud_food" },
      ),
    ).toEqual([]);
  });
});
