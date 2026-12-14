import { describe, expect, it } from "vitest";
import { enableMocking, isMockingEnabled } from "./enable-mocking";

describe("enableMocking", () => {
  it("is on by default so deployments without a backend still have data", () => {
    expect(isMockingEnabled).toBe(true);
  });

  it("resolves immediately outside the browser", async () => {
    await expect(enableMocking()).resolves.toBeUndefined();
  });
});
