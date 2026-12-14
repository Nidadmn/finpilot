import { describe, expect, it } from "vitest";
import { addMoney, parseMoney, subtractMoney, MoneyError } from "./money";

describe("parseMoney", () => {
  it.each([
    ["100", 10000],
    ["250.50", 25050],
    ["250,50", 25050],
    ["0.5", 50],
    ["1.005".slice(0, 4), 100], // "1.00"
    ["  42 ", 4200],
  ])("parses %s to %i", (input, expected) => {
    expect(parseMoney(input)).toBe(expected);
  });

  it.each(["", "abc", "-5", "1.005", "1,2,3", "12.", ".5"])(
    "rejects invalid input %j",
    (input) => {
      expect(() => parseMoney(input)).toThrow(MoneyError);
    },
  );
});

describe("addMoney / subtractMoney", () => {
  it("adds without float errors", () => {
    expect(addMoney(10, 20)).toBe(30);
  });

  it("allows negative results when subtracting (budget overspend)", () => {
    expect(subtractMoney(500000, 600000)).toBe(-100000);
  });

  it("throws on unsafe integers", () => {
    expect(() => addMoney(Number.MAX_SAFE_INTEGER, 1)).toThrow(MoneyError);
  });

  it("throws on non-integer input", () => {
    expect(() => addMoney(0.1, 0.2)).toThrow(MoneyError);
  });
});
