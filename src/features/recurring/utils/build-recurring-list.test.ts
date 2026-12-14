import { describe, expect, it } from "vitest";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import { seedRecurring } from "@/mocks/data/seed";
import { buildRecurringList } from "./build-recurring-list";

describe("buildRecurringList", () => {
  const list = buildRecurringList(seedRecurring, d("2026-11-14"));

  it("lists the next unpaid date and its urgency, soonest first", () => {
    expect(list.items.map((i) => [i.id, i.nextDue, i.status])).toEqual([
      ["rec_metro", "2026-11-02", "overdue"],
      ["rec_hosting", "2026-11-20", "due-soon"],
      ["rec_streaming", "2026-11-30", "scheduled"],
      ["rec_salary", "2026-12-01", "scheduled"],
      ["rec_rent", "2026-12-02", "scheduled"],
      ["rec_course", null, "ended"],
    ]);
  });

  it("totals every unpaid occurrence in the next 30 days, overdue ones included", () => {
    expect(list.upcoming).toEqual({
      through: "2026-12-14",
      // metro 4 x 250 (2, 16, 30 Nov and 14 Dec), hosting, streaming, rent
      expense: 4 * 25000 + 120000 + 19999 + 1200000,
      income: 3500000,
    });
  });

  it("is empty without rules", () => {
    expect(buildRecurringList([], d("2026-11-14")).upcoming).toMatchObject({
      income: 0,
      expense: 0,
    });
  });
});
