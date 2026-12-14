import { describe, expect, it } from "vitest";
import { toMonthKey } from "@/lib/finance/calendar-date";
import { anchorToMonth, shiftGoal } from "./demo";
import { seedGoals, seedTransactions } from "./seed";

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

describe("shiftGoal", () => {
  it("moves the start, the deadline and every contribution by the same months", () => {
    const [goal] = seedGoals.filter((g) => g.id === "goal_emergency");
    const moved = shiftGoal(goal!, 1);
    expect(moved.createdOn).toBe("2026-06-01");
    expect(moved.targetDate).toBe("2027-05-30");
    expect(moved.contributions.map((c) => c.date).at(-1)).toBe("2026-12-01");
    expect(moved.contributions).toHaveLength(goal!.contributions.length);
  });

  it("keeps a goal without a deadline without one", () => {
    const gift = seedGoals.find((g) => g.id === "goal_gift")!;
    expect(shiftGoal(gift, 3).targetDate).toBeUndefined();
  });
});
