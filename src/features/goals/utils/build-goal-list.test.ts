import { describe, expect, it } from "vitest";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import { seedGoals } from "@/mocks/data/seed";
import { buildGoalList } from "./build-goal-list";

describe("buildGoalList", () => {
  const list = buildGoalList(seedGoals, d("2026-11-14"));
  const byId = (id: string) => list.goals.find((g) => g.id === id)!.progress;

  it("orders by nearest deadline, then goals without one, completed last", () => {
    expect(list.goals.map((g) => g.id)).toEqual([
      "goal_emergency",
      "goal_holiday",
      "goal_gift",
      "goal_laptop",
    ]);
  });

  it("judges each seed goal on the given day", () => {
    expect(byId("goal_emergency")).toMatchObject({
      status: "on-track",
      saved: 3500000,
      monthsLeft: 6,
      requiredPerMonth: 416667,
    });
    expect(byId("goal_holiday")).toMatchObject({
      status: "behind",
      saved: 350000,
      monthsLeft: 8,
      requiredPerMonth: 268750,
    });
    expect(byId("goal_laptop").status).toBe("completed");
    expect(byId("goal_gift")).toMatchObject({ status: "no-deadline", ratio: 1 / 3 });
  });

  it("reports the day it judged on", () => {
    expect(list.today).toBe("2026-11-14");
  });
});
