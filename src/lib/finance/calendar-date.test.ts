import { describe, expect, it } from "vitest";
import {
  addMonths,
  addMonthsToKey,
  CalendarDateError,
  isWithinRange,
  monthRange,
  monthsBetween,
  parseCalendarDate,
  toCalendarDate,
  toMonthKey,
  addDays,
  daysBetween,
} from "./calendar-date";

describe("parseCalendarDate", () => {
  it.each(["2026-11-12", "2026-01-01", "2026-12-31", "2028-02-29"])(
    "accepts %s",
    (input) => {
      expect(parseCalendarDate(input)).toBe(input);
    },
  );

  it.each([
    "",
    "2026-1-1",
    "2026-13-01",
    "2026-00-10",
    "2026-11-31",
    "2026-02-29", // 2026 is not a leap year
    "2026-11-12T00:00:00Z",
    "12.11.2026",
  ])("rejects %j", (input) => {
    expect(() => parseCalendarDate(input)).toThrow(CalendarDateError);
  });
});

describe("toMonthKey", () => {
  it("extracts the month", () => {
    expect(toMonthKey(parseCalendarDate("2026-10-31"))).toBe("2026-10");
  });
});

describe("monthRange", () => {
  it("handles 30-day, 31-day and leap-year months", () => {
    expect(monthRange("2026-11").end).toBe("2026-11-30");
    expect(monthRange("2026-12").end).toBe("2026-12-31");
    expect(monthRange("2028-02").end).toBe("2028-02-29");
    expect(monthRange("2026-02").end).toBe("2026-02-28");
  });

  it("rejects bad month keys", () => {
    expect(() => monthRange("2026-1")).toThrow(CalendarDateError);
  });
});

describe("isWithinRange", () => {
  const { start, end } = monthRange("2026-11");

  it("includes both boundaries", () => {
    expect(isWithinRange(parseCalendarDate("2026-11-01"), start, end)).toBe(true);
    expect(isWithinRange(parseCalendarDate("2026-11-30"), start, end)).toBe(true);
  });

  it("excludes the neighbouring days", () => {
    expect(isWithinRange(parseCalendarDate("2026-10-31"), start, end)).toBe(false);
    expect(isWithinRange(parseCalendarDate("2026-12-01"), start, end)).toBe(false);
  });
});

describe("toCalendarDate", () => {
  it("uses the local calendar day, including just before midnight", () => {
    expect(toCalendarDate(new Date(2026, 9, 31, 23, 59))).toBe("2026-10-31");
    expect(toCalendarDate(new Date(2026, 10, 1, 0, 0))).toBe("2026-11-01");
  });
});

describe("addMonthsToKey / monthsBetween", () => {
  it.each([
    ["2026-11", 1, "2026-12"],
    ["2026-11", 2, "2027-01"],
    ["2026-01", -1, "2025-12"],
    ["2026-03", -14, "2025-01"],
    ["2026-05", 0, "2026-05"],
  ])("%s + %i = %s", (key, count, expected) => {
    expect(addMonthsToKey(key, count)).toBe(expected);
    expect(monthsBetween(key, expected)).toBe(count);
  });

  it("rejects a bad month key", () => {
    expect(() => addMonthsToKey("2026-13", 1)).toThrow(CalendarDateError);
  });
});

describe("addMonths", () => {
  const d = parseCalendarDate;
  it.each([
    ["2026-01-31", 1, "2026-02-28"],
    ["2028-01-31", 1, "2028-02-29"],
    ["2026-10-31", 1, "2026-11-30"],
    ["2026-03-31", -1, "2026-02-28"],
    ["2026-11-15", 2, "2027-01-15"],
    ["2026-12-31", 12, "2027-12-31"],
  ])("%s + %i month(s) = %s", (date, count, expected) => {
    expect(addMonths(d(date), count)).toBe(expected);
  });
});

describe("daysBetween / addDays", () => {
  const d = parseCalendarDate;

  it.each([
    ["2026-11-14", "2026-11-14", 0],
    ["2026-11-14", "2026-11-15", 1],
    ["2026-11-15", "2026-11-14", -1],
    ["2026-10-31", "2026-11-01", 1],
    ["2026-12-31", "2027-01-01", 1],
    ["2028-02-28", "2028-03-01", 2], // leap year
    ["2026-02-28", "2026-03-01", 1],
    ["2026-01-01", "2027-01-01", 365],
  ])("from %s to %s is %i days", (from, to, days) => {
    expect(daysBetween(d(from), d(to))).toBe(days);
    expect(addDays(d(from), days)).toBe(to);
  });

  it("ignores daylight saving changes (Europe moves clocks in late October)", () => {
    expect(daysBetween(d("2026-10-24"), d("2026-10-26"))).toBe(2);
    expect(addDays(d("2026-03-28"), 2)).toBe("2026-03-30");
  });
});
