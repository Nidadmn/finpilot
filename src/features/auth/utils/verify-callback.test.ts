import { describe, expect, it } from "vitest";
import { verifyCallback, verifyOutcome } from "./verify-callback";

describe("verify callback", () => {
  it("marks the page the link returns to", () => {
    expect(verifyCallback("/tr")).toBe("/tr?email-verified=1");
  });

  it.each([
    ["", null],
    ["email-verified=1", "verified"],
    ["email-verified=1&error=TOKEN_EXPIRED", "invalid-link"],
    ["error=TOKEN_EXPIRED", null],
  ])("reads %j as %s", (query, outcome) => {
    expect(verifyOutcome(new URLSearchParams(query))).toBe(outcome);
  });
});
