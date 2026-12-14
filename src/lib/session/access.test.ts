import { describe, expect, it } from "vitest";
import { pageAccess, safeNext } from "./access";

const base = { locale: "tr" as const, search: "", signedIn: false, demo: false };

describe("pageAccess", () => {
  it("sends a visitor without an account to the login page and back afterwards", () => {
    expect(pageAccess({ ...base, path: "/budgets", search: "?month=2026-11" })).toEqual({
      redirect: "/tr/login?next=%2Ftr%2Fbudgets%3Fmonth%3D2026-11",
    });
  });

  it("lets signed-in users and demo visitors in", () => {
    expect(pageAccess({ ...base, path: "/", signedIn: true })).toBeNull();
    expect(pageAccess({ ...base, path: "/goals", demo: true })).toBeNull();
  });

  it("keeps the login and sign-up pages open to everyone without a session", () => {
    expect(pageAccess({ ...base, path: "/login" })).toBeNull();
    expect(pageAccess({ ...base, path: "/signup", demo: true })).toBeNull();
  });

  it("sends signed-in users from the login page to the app", () => {
    expect(pageAccess({ ...base, locale: "en", path: "/login", signedIn: true })).toEqual(
      {
        redirect: "/en",
      },
    );
  });
});

describe("safeNext", () => {
  it("accepts a path on this site", () => {
    expect(safeNext("/tr/budgets?month=2026-11", "/tr")).toBe(
      "/tr/budgets?month=2026-11",
    );
  });

  it.each([
    null,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "budgets",
  ])("falls back for %j", (next) => {
    expect(safeNext(next, "/tr")).toBe("/tr");
  });
});
