import { describe, expect, it } from "vitest";
import { hasDemoCookie, isDemoMode, mockingSetting } from "./app-mode";

describe("mockingSetting", () => {
  it.each([
    ["enabled", "always"],
    ["disabled", "never"],
    [undefined, "on-request"],
    ["", "on-request"],
  ] as const)("reads %j as %s", (value, expected) => {
    expect(mockingSetting(value, false)).toBe(expected);
  });

  it("makes a build without a database a demo for everyone", () => {
    expect(mockingSetting(undefined, true)).toBe("always");
  });
});

describe("isDemoMode", () => {
  it("follows the cookie when the visitor chooses", () => {
    expect(isDemoMode("on-request", "a=1; finpilot-demo=1")).toBe(true);
    expect(isDemoMode("on-request", "a=1")).toBe(false);
  });

  it("lets the deployment setting win over the cookie", () => {
    expect(isDemoMode("always", "")).toBe(true);
    expect(isDemoMode("never", "finpilot-demo=1")).toBe(false);
  });

  it("does not mistake a similar cookie for the demo cookie", () => {
    expect(hasDemoCookie("finpilot-demo=0; x-finpilot-demo=1")).toBe(false);
  });
});
