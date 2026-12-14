import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/api-client";
import { validationIssues } from "@/lib/api/api-error-body";
import { transactionService } from "@/features/transactions/services/transaction.service";
import { parseCalendarDate } from "@/lib/finance/calendar-date";
import { budgetService } from "./budget.service";

const reject = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error("expected a rejection");
    },
    (error: unknown) => error,
  );

describe("budget API", () => {
  it("lists budgets with usage for the month", async () => {
    const list = await budgetService.list("2026-11");
    const food = list.budgets.find((b) => b.categoryId === "food");
    expect(food?.usage).toMatchObject({
      spent: 268025,
      remaining: 31975,
      status: "warning",
    });
  });

  it("rejects a malformed month with 400", async () => {
    const error = await reject(budgetService.list("2026-13"));
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(400);
  });

  it("reflects a new expense in the usage", async () => {
    await transactionService.create({
      accountId: "acc_main",
      categoryId: "food",
      title: "Market",
      amount: 31975,
      currency: "TRY",
      type: "EXPENSE",
      date: parseCalendarDate("2026-11-20"),
    });
    const list = await budgetService.list("2026-11");
    expect(list.budgets.find((b) => b.categoryId === "food")?.usage.status).toBe(
      "reached",
    );
  });

  it("creates, updates and deletes a budget", async () => {
    await budgetService.remove("bud_food");
    const created = await budgetService.create({
      categoryId: "food",
      monthlyLimit: 1000,
    });
    expect(created).toMatchObject({ categoryId: "food", monthlyLimit: 1000 });

    const updated = await budgetService.update(created.id, {
      categoryId: "food",
      monthlyLimit: 500000,
    });
    expect(updated.monthlyLimit).toBe(500000);

    await budgetService.remove(created.id);
    const list = await budgetService.list("2026-11");
    expect(list.budgets.some((b) => b.categoryId === "food")).toBe(false);
  });

  it("refuses a duplicate category with a field issue (422)", async () => {
    const error = await reject(
      budgetService.create({ categoryId: "food", monthlyLimit: 1000 }),
    );
    expect((error as ApiError).status).toBe(422);
    expect(validationIssues(error)).toEqual([
      { path: "categoryId", message: "Groceries already has a budget" },
    ]);
  });

  it("refuses a limit of zero (400)", async () => {
    const error = await reject(
      budgetService.create({ categoryId: "food", monthlyLimit: 0 }),
    );
    expect((error as ApiError).status).toBe(400);
  });

  it("answers 404 for an unknown budget", async () => {
    expect(((await reject(budgetService.remove("bud_x"))) as ApiError).status).toBe(404);
    const update = budgetService.update("bud_x", { categoryId: "food", monthlyLimit: 1 });
    expect(((await reject(update)) as ApiError).status).toBe(404);
  });
});
