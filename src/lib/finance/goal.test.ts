import { describe, expect, it } from "vitest";
import { parseCalendarDate as d } from "./calendar-date";
import { calculateGoalProgress, type Contribution } from "./goal";
import { MoneyError } from "./money";

const c = (date: string, amount: number): Contribution => ({ date: d(date), amount });

/** A year-long goal: 365 days from 2026-01-01 to 2027-01-01, ₺3.650 target. */
const yearGoal = (contributions: Contribution[], today: string) =>
  calculateGoalProgress({
    target: 365000,
    contributions,
    createdOn: d("2026-01-01"),
    targetDate: d("2027-01-01"),
    today: d(today),
  });

describe("calculateGoalProgress", () => {
  it("is on track exactly on the steady-saving line and behind one kuruş under it", () => {
    // 100 days in, a steady saver has 100/365 of the target: ₺1.000.
    expect(yearGoal([c("2026-03-01", 100000)], "2026-04-11")).toMatchObject({
      expectedSaved: 100000,
      status: "on-track",
    });
    expect(yearGoal([c("2026-03-01", 99999)], "2026-04-11").status).toBe("behind");
  });

  it("is on track on the start day with nothing saved", () => {
    expect(yearGoal([], "2026-01-01")).toMatchObject({
      saved: 0,
      expectedSaved: 0,
      status: "on-track",
      monthsLeft: 13,
      requiredPerMonth: Math.ceil(365000 / 13),
    });
  });

  it("splits what is left over the calendar months remaining, this one included", () => {
    const progress = yearGoal([c("2026-02-01", 65000)], "2026-11-14");
    expect(progress).toMatchObject({ remaining: 300000, monthsLeft: 3 });
    expect(progress.requiredPerMonth).toBe(100000); // Nov, Dec, Jan
  });

  it("needs everything that is left on the target day itself", () => {
    const progress = yearGoal([c("2026-06-01", 300000)], "2027-01-01");
    expect(progress).toMatchObject({
      daysLeft: 0,
      monthsLeft: 1,
      requiredPerMonth: 65000,
      expectedSaved: 365000,
      status: "behind",
    });
  });

  it("is overdue the day after an unfinished deadline", () => {
    expect(yearGoal([c("2026-06-01", 300000)], "2027-01-02")).toMatchObject({
      status: "overdue",
      daysLeft: -1,
      requiredPerMonth: null,
    });
  });

  it("is completed at exactly the target, even after the deadline", () => {
    expect(yearGoal([c("2026-06-01", 365000)], "2026-06-01")).toMatchObject({
      status: "completed",
      remaining: 0,
      ratio: 1,
    });
    expect(yearGoal([c("2026-06-01", 365000)], "2027-03-01").status).toBe("completed");
  });

  it("never reports a negative remainder when the target is exceeded", () => {
    expect(yearGoal([c("2026-06-01", 400000)], "2026-07-01")).toMatchObject({
      remaining: 0,
      ratio: 400000 / 365000,
      status: "completed",
    });
  });

  it("does not count contributions dated after today", () => {
    expect(
      yearGoal([c("2026-05-01", 1000), c("2026-12-01", 5000)], "2026-11-14").saved,
    ).toBe(1000);
  });

  it("has no schedule without a target date", () => {
    expect(
      calculateGoalProgress({
        target: 1000,
        contributions: [c("2026-01-05", 400)],
        createdOn: d("2026-01-01"),
        today: d("2026-11-14"),
      }),
    ).toEqual({
      target: 1000,
      saved: 400,
      remaining: 600,
      ratio: 0.4,
      status: "no-deadline",
      daysLeft: null,
      monthsLeft: null,
      requiredPerMonth: null,
      expectedSaved: null,
    });
  });

  it("handles a goal created and due on the same day", () => {
    const progress = calculateGoalProgress({
      target: 1000,
      contributions: [],
      createdOn: d("2026-11-14"),
      targetDate: d("2026-11-14"),
      today: d("2026-11-14"),
    });
    expect(progress).toMatchObject({ status: "behind", requiredPerMonth: 1000 });
  });

  it.each([0, -1, 10.5])("rejects a target of %s", (target) => {
    expect(() =>
      calculateGoalProgress({
        target,
        contributions: [],
        createdOn: d("2026-01-01"),
        today: d("2026-01-01"),
      }),
    ).toThrow(MoneyError);
  });
});
