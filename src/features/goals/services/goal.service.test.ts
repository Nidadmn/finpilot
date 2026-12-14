import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/api-client";
import { validationIssues } from "@/lib/api/api-error-body";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import { goalService } from "./goal.service";

const reject = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error("expected a rejection");
    },
    (error: unknown) => error as ApiError,
  );

describe("goal API", () => {
  it("lists goals with progress judged on the server's today", async () => {
    const list = await goalService.list();
    expect(list.today).toBe("2026-11-14");
    expect(list.goals.map((g) => g.progress.status)).toEqual([
      "on-track",
      "behind",
      "no-deadline",
      "completed",
    ]);
  });

  it("starts a new goal today with no money saved", async () => {
    const goal = await goalService.create({
      name: "Bike",
      targetAmount: 1200000,
      targetDate: d("2027-05-31"),
    });
    expect(goal).toMatchObject({ createdOn: "2026-11-14", contributions: [] });

    const listed = (await goalService.list()).goals.find((g) => g.id === goal.id);
    expect(listed?.progress).toMatchObject({
      saved: 0,
      monthsLeft: 7,
      requiredPerMonth: Math.ceil(1200000 / 7),
      status: "on-track",
    });
  });

  it("refuses a deadline that is not in the future (422 on the field)", async () => {
    const error = await reject(
      goalService.create({
        name: "Bike",
        targetAmount: 1000,
        targetDate: d("2026-11-14"),
      }),
    );
    expect(error.status).toBe(422);
    expect(validationIssues(error)).toEqual([
      { path: "targetDate", message: "Pick a date after 14 Nov 2026" },
    ]);
  });

  it("edits a goal without touching its start or history, and can drop the deadline", async () => {
    const updated = await goalService.update("goal_holiday", {
      name: "Holiday in Italy",
      targetAmount: 3000000,
    });
    expect(updated).toMatchObject({ name: "Holiday in Italy", createdOn: "2026-09-01" });
    expect(updated.targetDate).toBeUndefined();
    expect(updated.contributions).toHaveLength(2);
  });

  it("lets an edited deadline go back as far as the day after the start", async () => {
    const error = await reject(
      goalService.update("goal_holiday", {
        name: "Holiday",
        targetAmount: 1000,
        targetDate: d("2026-09-01"),
      }),
    );
    expect(validationIssues(error)[0]?.message).toBe("Pick a date after 1 Sept 2026");
  });

  it("adds money, which moves a goal from behind to on track", async () => {
    await goalService.contribute("goal_holiday", {
      amount: 400000,
      date: d("2026-11-14"),
    });
    const holiday = (await goalService.list()).goals.find((g) => g.id === "goal_holiday");
    expect(holiday?.progress).toMatchObject({ saved: 750000, status: "on-track" });
  });

  it("refuses money dated in the future or before the goal started", async () => {
    const future = await reject(
      goalService.contribute("goal_holiday", { amount: 100, date: d("2026-11-15") }),
    );
    expect(validationIssues(future)).toEqual([
      { path: "date", message: "The date can't be in the future" },
    ]);
    const early = await reject(
      goalService.contribute("goal_holiday", { amount: 100, date: d("2026-08-31") }),
    );
    expect(early.status).toBe(422);
  });

  it("answers 404 for an unknown goal", async () => {
    expect((await reject(goalService.remove("goal_x"))).status).toBe(404);
    const contribute = goalService.contribute("goal_x", {
      amount: 1,
      date: d("2026-11-14"),
    });
    expect((await reject(contribute)).status).toBe(404);
  });

  it("deletes a goal", async () => {
    await goalService.remove("goal_gift");
    expect((await goalService.list()).goals.some((g) => g.id === "goal_gift")).toBe(
      false,
    );
  });
});
