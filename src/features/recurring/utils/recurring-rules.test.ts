import { describe, expect, it } from "vitest";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import { seedCategories } from "@/mocks/data/seed";
import type { RecurringInput } from "../schemas/recurring.schema";
import { recurringIssues } from "./recurring-rules";

const rent: RecurringInput = {
  title: "Rent",
  type: "EXPENSE",
  categoryId: "rent",
  amount: 1000,
  frequency: "MONTHLY",
  interval: 1,
  startDate: d("2026-01-01"),
};
const check = (patch: Partial<RecurringInput>) =>
  recurringIssues({ ...rent, ...patch }, { categories: seedCategories });

describe("recurringIssues", () => {
  it("accepts a valid schedule, also one ending on its start day", () => {
    expect(check({})).toEqual([]);
    expect(check({ endDate: d("2026-01-01") })).toEqual([]);
  });

  it("requires a category of the payment's type", () => {
    expect(check({ categoryId: "salary" })).toEqual([
      { path: "categoryId", message: "Pick an expense category" },
    ]);
    expect(check({ type: "INCOME" })).toEqual([
      { path: "categoryId", message: "Pick an income category" },
    ]);
    expect(check({ categoryId: "nope" })[0]?.message).toBe("Category does not exist");
  });

  it("refuses an end before the start", () => {
    expect(check({ endDate: d("2025-12-31") })).toEqual([
      { path: "endDate", message: "End date must be on or after the start" },
    ]);
  });
});
