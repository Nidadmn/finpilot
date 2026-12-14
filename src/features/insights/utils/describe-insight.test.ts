import { describe, expect, it } from "vitest";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import type { Insight } from "../schemas/insight.schema";
import { describeInsight } from "./describe-insight";

const context = {
  month: "2026-11",
  categoryName: (id: string) => ({ food: "Groceries", rent: "Rent" })[id] ?? id,
};
const text = (insight: Insight) => describeInsight(insight, context);

describe("describeInsight", () => {
  it("names the category and links to the month's budgets", () => {
    expect(
      text({
        id: "budget-limit:food",
        rule: "budget-limit",
        severity: "warning",
        categoryId: "food",
        spent: 268025,
        limit: 300000,
        remaining: 31975,
        ratio: 0.8934,
      }),
    ).toEqual({
      title: "Groceries budget is 89% used",
      detail: "₺319,75 left of ₺3.000,00.",
      link: { label: "Budgets", href: "/budgets?month=2026-11" },
    });
  });

  it("words a budget used to the last kuruş differently", () => {
    expect(
      text({
        id: "budget-limit:rent",
        rule: "budget-limit",
        severity: "warning",
        categoryId: "rent",
        spent: 1200000,
        limit: 1200000,
        remaining: 0,
        ratio: 1,
      }).title,
    ).toBe("Rent budget is used up");
  });

  it("links a spike to that category's transactions in the month", () => {
    expect(
      text({
        id: "spending-spike:food",
        rule: "spending-spike",
        severity: "warning",
        categoryId: "food",
        amount: 150000,
        average: 100000,
        change: 0.5,
        months: 2,
      }),
    ).toEqual({
      title: "Groceries spending is up 50%",
      detail:
        "₺1.500,00 this month against an average of ₺1.000,00 over the previous 2 months.",
      link: {
        label: "Transactions",
        href: "/transactions?type=EXPENSE&categoryId=food&startDate=2026-11-01&endDate=2026-11-30",
      },
    });
  });

  it("explains a month spent beyond income", () => {
    expect(
      text({
        id: "savings-low",
        rule: "savings-low",
        severity: "warning",
        rate: -0.5,
        net: -50000,
      }).detail,
    ).toBe("You spent ₺500,00 more than you earned.");
  });

  it("says today and in N days for upcoming payments", () => {
    const due = (days: number): Insight => ({
      id: "payment-due-soon:x",
      rule: "payment-due-soon",
      severity: "info",
      recurringId: "x",
      title: "Hosting",
      amount: 120000,
      dueDate: d("2026-11-20"),
      days,
    });
    expect(text(due(0)).title).toBe("Hosting is due today");
    expect(text(due(1)).title).toBe("Hosting is due in 1 day");
    expect(text(due(6)).title).toBe("Hosting is due in 6 days");
  });
});
