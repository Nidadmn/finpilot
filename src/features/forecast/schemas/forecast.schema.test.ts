import { describe, expect, it } from "vitest";
import { forecastQuerySchema } from "./forecast.schema";

describe("forecastQuerySchema", () => {
  it("defaults to 90 days and accepts 30, 60 and 90 from a query string", () => {
    expect(forecastQuerySchema.parse({})).toEqual({ days: 90 });
    expect(forecastQuerySchema.parse({ days: "30" })).toEqual({ days: 30 });
    expect(forecastQuerySchema.parse({ days: "60" })).toEqual({ days: 60 });
  });

  it.each(["45", "0", "abc", "365"])("rejects %s days", (days) => {
    expect(forecastQuerySchema.safeParse({ days }).success).toBe(false);
  });
});
