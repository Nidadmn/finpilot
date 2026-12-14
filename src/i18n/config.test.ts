import { describe, expect, it } from "vitest";
import { isLocale, localizePath, negotiateLocale, stripLocale } from "./config";

describe("negotiateLocale", () => {
  it.each([
    [null, "tr"],
    ["", "tr"],
    ["en-US,en;q=0.9", "en"],
    ["tr-TR,tr;q=0.9,en;q=0.8", "tr"],
    ["de-DE,de;q=0.9", "tr"],
    ["de;q=1,en;q=0.5,tr;q=0.7", "tr"],
    ["en;q=0", "tr"],
    ["fr, EN-gb;q=0.8", "en"],
  ])("%j -> %s", (header, expected) => {
    expect(negotiateLocale(header)).toBe(expected);
  });
});

describe("paths", () => {
  it("adds the language prefix", () => {
    expect(localizePath("/", "tr")).toBe("/tr");
    expect(localizePath("/budgets?month=2026-11", "en")).toBe(
      "/en/budgets?month=2026-11",
    );
  });

  it("removes it again", () => {
    expect(stripLocale("/tr")).toBe("/");
    expect(stripLocale("/en/goals")).toBe("/goals");
    expect(stripLocale("/budgets")).toBe("/budgets");
  });

  it("only accepts supported languages", () => {
    expect(isLocale("tr")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
