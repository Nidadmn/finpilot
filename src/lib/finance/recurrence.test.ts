import { describe, expect, it } from "vitest";
import { parseCalendarDate as d, type CalendarDate } from "./calendar-date";
import {
  dueStatus,
  nextOccurrence,
  occurrence,
  occurrencesBetween,
  type Schedule,
} from "./recurrence";

const monthly = (start: string, extra: Partial<Schedule> = {}): Schedule => ({
  startDate: d(start),
  frequency: "MONTHLY",
  interval: 1,
  ...extra,
});

const first = (schedule: Schedule, count: number) =>
  Array.from({ length: count }, (_, n) => occurrence(schedule, n));

describe("occurrence", () => {
  it("keeps a month-end anchor instead of drifting to the shortest month", () => {
    expect(first(monthly("2026-01-31"), 5)).toEqual([
      "2026-01-31",
      "2026-02-28",
      "2026-03-31",
      "2026-04-30",
      "2026-05-31",
    ]);
  });

  it("lands on 29 February in a leap year and on the 28th otherwise", () => {
    const yearly: Schedule = {
      startDate: d("2028-02-29"),
      frequency: "YEARLY",
      interval: 1,
    };
    expect(first(yearly, 5)).toEqual([
      "2028-02-29",
      "2029-02-28",
      "2030-02-28",
      "2031-02-28",
      "2032-02-29",
    ]);
  });

  it("steps weekly across month and year ends", () => {
    const weekly: Schedule = {
      startDate: d("2026-12-24"),
      frequency: "WEEKLY",
      interval: 1,
    };
    expect(first(weekly, 3)).toEqual(["2026-12-24", "2026-12-31", "2027-01-07"]);
  });

  it("supports intervals (every 2 weeks, every 3 months)", () => {
    const biweekly: Schedule = {
      startDate: d("2026-11-06"),
      frequency: "WEEKLY",
      interval: 2,
    };
    expect(first(biweekly, 3)).toEqual(["2026-11-06", "2026-11-20", "2026-12-04"]);
    expect(first(monthly("2026-11-30", { interval: 3 }), 3)).toEqual([
      "2026-11-30",
      "2027-02-28",
      "2027-05-30",
    ]);
  });
});

describe("nextOccurrence", () => {
  const rent = monthly("2026-01-31");

  it.each<[string, string]>([
    ["2026-01-01", "2026-01-31"], // before the start
    ["2026-01-31", "2026-01-31"], // on an occurrence
    ["2026-02-01", "2026-02-28"],
    ["2026-02-28", "2026-02-28"],
    ["2026-03-01", "2026-03-31"],
    ["2026-12-31", "2026-12-31"],
    ["2027-01-01", "2027-01-31"],
    ["2031-06-15", "2031-06-30"], // far from the start
  ])("on or after %s is %s", (date, expected) => {
    expect(nextOccurrence(rent, d(date))).toBe(expected);
  });

  it("is the end date itself when an occurrence falls on it, then null", () => {
    const ending = monthly("2026-01-15", { endDate: d("2026-03-15") });
    expect(nextOccurrence(ending, d("2026-03-01"))).toBe("2026-03-15");
    expect(nextOccurrence(ending, d("2026-03-16"))).toBeNull();
  });

  it("finds weekly occurrences far ahead without drifting", () => {
    const weekly: Schedule = {
      startDate: d("2026-01-05"),
      frequency: "WEEKLY",
      interval: 1,
    };
    expect(nextOccurrence(weekly, d("2027-01-01"))).toBe("2027-01-04");
  });

  it.each([0, -1, 1.5])("rejects an interval of %s", (interval) => {
    expect(() =>
      nextOccurrence(monthly("2026-01-01", { interval }), d("2026-02-01")),
    ).toThrow(RangeError);
  });
});

describe("occurrencesBetween", () => {
  it("includes both ends of the range", () => {
    expect(
      occurrencesBetween(monthly("2026-01-31"), d("2026-02-28"), d("2026-04-30")),
    ).toEqual(["2026-02-28", "2026-03-31", "2026-04-30"]);
  });

  it("stops at the end date", () => {
    const ending = monthly("2026-01-10", { endDate: d("2026-02-10") });
    expect(occurrencesBetween(ending, d("2026-01-01"), d("2026-12-31"))).toEqual([
      "2026-01-10",
      "2026-02-10",
    ]);
  });

  it("is empty when nothing falls in the range", () => {
    expect(
      occurrencesBetween(monthly("2026-01-31"), d("2026-02-01"), d("2026-02-27")),
    ).toEqual([]);
    expect(
      occurrencesBetween(monthly("2027-01-01"), d("2026-01-01"), d("2026-12-31")),
    ).toEqual([]);
  });
});

describe("dueStatus", () => {
  const today = d("2026-11-14");
  it.each<[CalendarDate | null, string]>([
    [d("2026-11-13"), "overdue"],
    [d("2026-11-14"), "due-soon"],
    [d("2026-11-21"), "due-soon"],
    [d("2026-11-22"), "scheduled"],
    [null, "ended"],
  ])("%s is %s on 14 Nov", (next, status) => {
    expect(dueStatus(next, today)).toBe(status);
  });
});
