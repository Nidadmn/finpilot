import { describe, expect, it } from "vitest";
import { APP_TIME_ZONE, todayIn } from "./today";

describe("todayIn", () => {
  it("is already tomorrow in Istanbul while UTC is still on the previous day", () => {
    // 22:30 UTC on 31 October is 01:30 on 1 November in Istanbul (UTC+3).
    const now = new Date("2026-10-31T22:30:00Z");
    expect(todayIn("UTC", now)).toBe("2026-10-31");
    expect(todayIn(APP_TIME_ZONE, now)).toBe("2026-11-01");
  });
});
