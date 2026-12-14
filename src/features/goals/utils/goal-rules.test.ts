import { describe, expect, it } from "vitest";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import { contributionIssues, goalIssues } from "./goal-rules";

describe("goalIssues", () => {
  const goal = (targetDate?: string) => ({
    name: "Car",
    targetAmount: 1000,
    targetDate: targetDate ? d(targetDate) : undefined,
  });

  it("accepts no deadline, or one after the start", () => {
    expect(goalIssues(goal(), d("2026-11-14"))).toEqual([]);
    expect(goalIssues(goal("2026-11-15"), d("2026-11-14"))).toEqual([]);
  });

  it.each(["2026-11-14", "2026-11-13"])("rejects a deadline of %s", (date) => {
    expect(goalIssues(goal(date), d("2026-11-14"))).toEqual([
      { path: "targetDate", message: "Pick a date after 14 Nov 2026" },
    ]);
  });
});

describe("contributionIssues", () => {
  const context = { createdOn: d("2026-05-01"), today: d("2026-11-14") };
  const on = (date: string) =>
    contributionIssues({ amount: 100, date: d(date) }, context);

  it("accepts the start day, today and anything between", () => {
    expect(on("2026-05-01")).toEqual([]);
    expect(on("2026-11-14")).toEqual([]);
  });

  it("rejects tomorrow", () => {
    expect(on("2026-11-15")).toEqual([
      { path: "date", message: "The date can't be in the future" },
    ]);
  });

  it("rejects the day before the goal started", () => {
    expect(on("2026-04-30")).toEqual([
      { path: "date", message: "The goal started on 1 May 2026" },
    ]);
  });
});
