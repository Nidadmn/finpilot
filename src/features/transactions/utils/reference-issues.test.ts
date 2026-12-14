import { describe, expect, it } from "vitest";
import { seedAccounts, seedCategories } from "@/mocks/data/seed";
import { referenceIssues } from "./reference-issues";

const context = { accounts: seedAccounts, categories: seedCategories };

describe("referenceIssues", () => {
  it("accepts an existing account and a category of the same type", () => {
    expect(
      referenceIssues(
        { accountId: "acc_main", categoryId: "food", type: "EXPENSE" },
        context,
      ),
    ).toEqual([]);
  });

  it("rejects an income filed under an expense category", () => {
    expect(
      referenceIssues(
        { accountId: "acc_main", categoryId: "food", type: "INCOME" },
        context,
      ),
    ).toEqual([{ path: "categoryId", message: "Pick an income category" }]);
  });

  it("rejects an expense filed under an income category", () => {
    expect(
      referenceIssues(
        { accountId: "acc_main", categoryId: "salary", type: "EXPENSE" },
        context,
      ),
    ).toEqual([{ path: "categoryId", message: "Pick an expense category" }]);
  });

  it("reports every unknown reference at once", () => {
    expect(
      referenceIssues(
        { accountId: "acc_x", categoryId: "cat_x", type: "EXPENSE" },
        context,
      ),
    ).toEqual([
      { path: "accountId", message: "Account not found" },
      { path: "categoryId", message: "Category not found" },
    ]);
  });
});
