import { describe, expect, it } from "vitest";
import { calculateBudgetUsage } from "./budget";
import { parseCalendarDate } from "./calendar-date";
import { MoneyError } from "./money";
import type { Flow } from "./summary";

const f = (
  date: string,
  amount: number,
  categoryId = "food",
  type: Flow["type"] = "EXPENSE",
) => ({
  date: parseCalendarDate(date),
  amount,
  categoryId,
  type,
});

const usage = (flows: Flow[], limit = 100000, month = "2026-11") =>
  calculateBudgetUsage({ limit, categoryId: "food", month, flows });

describe("calculateBudgetUsage", () => {
  // Table of the boundaries that matter: below warning, at warning, one
  // kuruş under the limit, exactly at it, one kuruş over, far over.
  it.each([
    [0, "ok", 100000],
    [79999, "ok", 20001],
    [80000, "warning", 20000],
    [99999, "warning", 1],
    [100000, "reached", 0],
    [100001, "over", -1],
    [250000, "over", -150000],
  ])("spent %i of 100000 is %s with %i remaining", (spent, status, remaining) => {
    const flows = spent > 0 ? [f("2026-11-10", spent)] : [];
    expect(usage(flows)).toMatchObject({ spent, status, remaining });
  });

  it("is ok with nothing spent in an empty month", () => {
    expect(usage([])).toEqual({
      limit: 100000,
      spent: 0,
      remaining: 100000,
      ratio: 0,
      status: "ok",
    });
  });

  it("counts the last day of the month and not the first day of the next", () => {
    const flows = [
      f("2026-10-31", 40000),
      f("2026-11-01", 30000),
      f("2026-11-30", 20000),
      f("2026-12-01", 99999),
    ];
    expect(usage(flows).spent).toBe(50000);
    expect(usage(flows, 100000, "2026-10").spent).toBe(40000);
    expect(usage(flows, 100000, "2026-12").spent).toBe(99999);
  });

  it("starts from zero again in the next month", () => {
    const flows = [f("2026-11-20", 150000)];
    expect(usage(flows).status).toBe("over");
    expect(usage(flows, 100000, "2026-12")).toMatchObject({ spent: 0, status: "ok" });
  });

  it("ignores other categories and income", () => {
    const flows = [
      f("2026-11-05", 50000, "rent"),
      f("2026-11-06", 70000, "food", "INCOME"),
      f("2026-11-07", 1000),
    ];
    expect(usage(flows).spent).toBe(1000);
  });

  it("adds many small amounts without float drift", () => {
    const flows = Array.from({ length: 10 }, (_, i) =>
      f(`2026-11-${String(i + 1).padStart(2, "0")}`, 10000),
    );
    expect(usage(flows)).toMatchObject({
      spent: 100000,
      status: "reached",
      remaining: 0,
      ratio: 1,
    });
  });

  it("honours a custom warning threshold", () => {
    const flows = [f("2026-11-10", 50000)];
    expect(
      calculateBudgetUsage({
        limit: 100000,
        categoryId: "food",
        month: "2026-11",
        flows,
        warnAt: 0.5,
      }).status,
    ).toBe("warning");
  });

  it("rounds the warning point up to a whole kuruş", () => {
    // 80% of 99 kuruş is 79.2: 79 is still ok, 80 warns.
    expect(usage([f("2026-11-10", 79)], 99).status).toBe("ok");
    expect(usage([f("2026-11-10", 80)], 99).status).toBe("warning");
  });

  it.each([0, -100, 12.5])("rejects a limit of %s", (limit) => {
    expect(() => usage([], limit)).toThrow(MoneyError);
  });
});
