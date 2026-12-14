import { describe, expect, it } from "vitest";
import { seedAccounts, seedTransactions } from "@/mocks/data/seed";
import { dashboardSummarySchema } from "../schemas/dashboard-summary.schema";
import { buildDashboardSummary } from "./build-dashboard-summary";

const initialBalance = seedAccounts[0]!.initialBalance;
const build = (month: string, flows = seedTransactions) =>
  buildDashboardSummary({ flows, initialBalance, month, months: 3 });

describe("buildDashboardSummary", () => {
  it("summarises November from the seed data", () => {
    const summary = build("2026-11");
    expect(summary.totals).toEqual({ income: 3500000, expense: 1697925, net: 1802075 });
    expect(summary.previousTotals).toEqual({
      income: 3950000,
      expense: 1732025,
      net: 2217975,
    });
    expect(summary.balance).toBe(4500000 + 2217975 + 1802075);
    expect(summary.trend.map((m) => m.month)).toEqual(["2026-09", "2026-10", "2026-11"]);
    expect(summary.expenseByCategory[0]).toMatchObject({
      categoryId: "rent",
      amount: 1200000,
    });
  });

  it("produces data the API schema accepts", () => {
    expect(dashboardSummarySchema.safeParse(build("2026-11")).success).toBe(true);
  });

  it("changes every figure when a transaction is removed", () => {
    const before = build("2026-11");
    const after = build(
      "2026-11",
      seedTransactions.filter((t) => t.id !== "txn_015"), // Concert Ticket, 799,00 TL
    );
    expect(after.totals.expense).toBe(before.totals.expense - 79900);
    expect(after.balance).toBe(before.balance + 79900);
    expect(after.trend[2]?.expense).toBe(before.trend[2]!.expense - 79900);
    expect(
      after.expenseByCategory.find((c) => c.categoryId === "entertainment"),
    ).toBeUndefined();
  });

  it("is all zeros for a month without activity, but still has a balance", () => {
    const summary = build("2027-01");
    expect(summary.totals).toEqual({ income: 0, expense: 0, net: 0 });
    expect(summary.balance).toBe(build("2026-11").balance);
    expect(summary.expenseByCategory).toEqual([]);
  });
});
