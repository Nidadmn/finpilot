import { describe, expect, it } from "vitest";
import { parseCalendarDate } from "./calendar-date";
import {
  formatAxisMoney,
  formatCalendarDate,
  formatDayMonth,
  formatMoney,
  formatMoneyInput,
  formatMonthKey,
  formatShortMonth,
  formatSignedMoney,
  getFormat,
} from "./format";

const tr = getFormat("tr");

describe("money in Turkish", () => {
  it.each([
    [125050, "₺1.250,50"],
    [5, "₺0,05"],
    [0, "₺0,00"],
    [350000000, "₺3.500.000,00"],
  ])("formats %i as %s", (minor, expected) => {
    expect(tr.money(minor)).toBe(expected);
  });

  it("formats negative amounts", () => {
    expect(tr.money(-100000)).toBe("-₺1.000,00");
  });
});

describe("money in English", () => {
  it.each([
    [125050, "₺1,250.50"],
    [5, "₺0.05"],
    [350000000, "₺3,500,000.00"],
  ])("formats %i as %s", (minor, expected) => {
    expect(formatMoney(minor)).toBe(expected);
  });
});

describe("dates and percentages per language", () => {
  const date = parseCalendarDate("2026-11-12");
  it("writes dates and months in the UI language", () => {
    expect(tr.date(date)).toBe("12 Kas 2026");
    expect(tr.monthKey("2026-11")).toBe("Kasım 2026");
    expect(getFormat("en").date(date)).toBe("12 Nov 2026");
  });
  it("puts the percent sign where each language expects it", () => {
    expect(tr.percent(0.12)).toBe("%12");
    expect(getFormat("en").percent(0.12)).toBe("12%");
    expect(tr.signedPercent(0.12)).toBe("+%12");
  });
});

describe("formatSignedMoney", () => {
  it("marks income with + and expense with a minus sign", () => {
    expect(formatSignedMoney(25050, "INCOME")).toBe("+₺250.50");
    expect(tr.signedMoney(25050, "EXPENSE")).toBe("−₺250,50");
  });
});

describe("formatMoneyInput", () => {
  it.each([
    [125050, "1250.50"],
    [5, "0.05"],
    [100, "1.00"],
    [-2550, "-25.50"],
  ])("formats %i as %s", (minor, expected) => {
    expect(formatMoneyInput(minor)).toBe(expected);
  });
});

describe("formatCalendarDate", () => {
  it("formats without shifting the day", () => {
    expect(formatCalendarDate(parseCalendarDate("2026-10-31"))).toBe("31 Oct 2026");
    expect(formatCalendarDate(parseCalendarDate("2026-01-01"))).toBe("1 Jan 2026");
  });
});

describe("formatMonthKey / formatShortMonth", () => {
  it("names the month", () => {
    expect(formatMonthKey("2026-11")).toBe("November 2026");
    expect(formatShortMonth("2026-02")).toBe("Feb");
  });
});

describe("formatDayMonth / formatAxisMoney", () => {
  it("formats a short day and month in UTC", () => {
    expect(formatDayMonth(parseCalendarDate("2026-11-05"))).toBe("5 Nov");
  });

  it.each([
    [0, "₺0"],
    [4250000, "₺42.5k"],
    [-150000, "-₺1.5k"],
    [123456789, "₺1.2m"], // en-GB writes millions as "m"
  ])("formats %i kuruş as %s", (minor, text) => {
    expect(formatAxisMoney(minor)).toBe(text);
  });
});
