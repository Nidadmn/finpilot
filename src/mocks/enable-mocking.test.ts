import { describe, expect, it } from "vitest";
import { enableMocking } from "./enable-mocking";

describe("enableMocking", () => {
  it("resolves immediately outside the browser", async () => {
    await expect(enableMocking()).resolves.toBeUndefined();
  });
});
