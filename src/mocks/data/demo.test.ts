import { describe, expect, it } from "vitest";
import { toMonthKey } from "@/lib/finance/calendar-date";
import { anchorToMonth } from "./demo";
import { seedTransactions } from "./seed";

describe("anchorToMonth", () => {
  it("makes the latest month the target month and keeps the month gaps", () => {
    const shifted = anchorToMonth(seedTransactions, "2027-03");
    const months = new Set(shifted.map((t) => toMonthKey(t.date)));
    expect([...months].sort()).toEqual(["2027-02", "2027-03"]);
  });

  it("clamps the 31st in a shorter month", () => {
    // Seed has 2026-10-31; anchoring Nov to Mar moves Oct to Feb.
    const shifted = anchorToMonth(seedTransactions, "2027-03");
    expect(shifted.find((t) => t.id === "txn_008")?.date).toBe("2027-02-28");
  });

  it("leaves the data alone when it is already anchored", () => {
    expect(anchorToMonth(seedTransactions, "2026-11")).toEqual(seedTransactions);
  });

  it("does not modify its input", () => {
    const before = seedTransactions.map((t) => t.date);
    anchorToMonth(seedTransactions, "2030-01");
    expect(seedTransactions.map((t) => t.date)).toEqual(before);
  });
});
