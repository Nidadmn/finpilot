import { describe, expect, it } from "vitest";
import { transactionService } from "@/features/transactions/services/transaction.service";
import { ApiError } from "@/lib/api/api-client";
import { validationIssues } from "@/lib/api/api-error-body";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import { db } from "@/mocks/db";
import { recurringService } from "./recurring.service";

const reject = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error("expected a rejection");
    },
    (error: unknown) => error as ApiError,
  );

describe("recurring API", () => {
  it("records a payment as a linked transaction and moves the next due date", async () => {
    const { recurring, transaction } = await recurringService.pay("rec_metro");
    expect(transaction).toMatchObject({
      title: "Metro card top-up",
      amount: 25000,
      date: "2026-11-14",
      recurringId: "rec_metro",
    });
    expect(recurring.paidThrough).toBe("2026-11-02");

    const metro = (await recurringService.list()).items.find((i) => i.id === "rec_metro");
    expect(metro).toMatchObject({ nextDue: "2026-11-16", status: "due-soon" });

    const page = await transactionService.list({ search: "Metro card top-up" });
    expect(page.data.some((t) => t.id === transaction.id)).toBe(true);
  });

  it("refuses to record a payment that is not due (422 with the reason)", async () => {
    const error = await reject(recurringService.pay("rec_rent"));
    expect(error.status).toBe(422);
    expect(validationIssues(error)[0]?.message).toBe("Not due until 2 Dec 2026");
  });

  it("keeps recorded payments when the schedule is edited", async () => {
    const updated = await recurringService.update("rec_rent", {
      title: "Rent",
      type: "EXPENSE",
      categoryId: "rent",
      amount: 1300000,
      frequency: "MONTHLY",
      interval: 1,
      startDate: d("2026-01-02"),
    });
    expect(updated).toMatchObject({ amount: 1300000, paidThrough: "2026-11-02" });
  });

  it("creates a schedule starting unpaid, and rejects a mismatched category", async () => {
    const created = await recurringService.create({
      title: "Gym",
      type: "EXPENSE",
      categoryId: "entertainment",
      amount: 90000,
      frequency: "MONTHLY",
      interval: 1,
      startDate: d("2026-11-10"),
    });
    expect(created.paidThrough).toBeUndefined();
    const gym = (await recurringService.list()).items.find((i) => i.id === created.id);
    expect(gym).toMatchObject({ nextDue: "2026-11-10", status: "overdue" });

    const error = await reject(
      recurringService.create({ ...created, categoryId: "salary", endDate: undefined }),
    );
    expect(validationIssues(error)).toEqual([
      { path: "categoryId", message: "Pick an expense category" },
    ]);
  });

  it("answers 404 for an unknown schedule", async () => {
    expect((await reject(recurringService.pay("rec_x"))).status).toBe(404);
    expect((await reject(recurringService.remove("rec_x"))).status).toBe(404);
  });
});

describe("recurring links on transactions", () => {
  it("cannot be set by a client creating a transaction", async () => {
    const created = await transactionService.create({
      accountId: "acc_main",
      categoryId: "salary",
      title: "Bonus",
      amount: 1000,
      currency: "TRY",
      type: "INCOME",
      date: d("2026-11-14"),
      // @ts-expect-error -- not part of the create input; the server must ignore it
      recurringId: "rec_salary",
    });
    expect(db.transactions.find(created.id)?.recurringId).toBeUndefined();
  });

  it("survives editing the transaction", async () => {
    const edited = await transactionService.update("txn_009", {
      accountId: "acc_main",
      categoryId: "salary",
      title: "Monthly Salary (corrected)",
      amount: 3600000,
      currency: "TRY",
      type: "INCOME",
      date: d("2026-11-01"),
    });
    expect(edited.recurringId).toBe("rec_salary");
  });
});
