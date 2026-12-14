import { describe, expect, it } from "vitest";
import { pageAccess, safeNext } from "./access";

const base = {
  locale: "tr" as const,
  search: "",
  signedIn: false,
  demo: false,
  accounts: true,
};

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
    expect(pageAccess({ ...base, path: "/forgot-password" })).toBeNull();
    expect(
      pageAccess({ ...base, path: "/reset-password", search: "?token=t" }),
    ).toBeNull();
  });

  it("sends the reset pages to the login page when the site cannot send email", () => {
    expect(pageAccess({ ...base, path: "/forgot-password", email: false })).toEqual({
      redirect: "/tr/login",
    });
    expect(pageAccess({ ...base, path: "/reset-password", email: false })).toEqual({
      redirect: "/tr/login",
    });
    expect(pageAccess({ ...base, path: "/login", email: false })).toBeNull();
  });

  it("sends signed-in users from the login page to the app", () => {
    expect(pageAccess({ ...base, locale: "en", path: "/login", signedIn: true })).toEqual(
      {
        redirect: "/en",
      },
    );
  });
});

describe("pageAccess on a demo-only site", () => {
  const demoSite = { ...base, demo: true, accounts: false };

  it("opens the app directly", () => {
    expect(pageAccess({ ...demoSite, path: "/" })).toBeNull();
  });

  it("sends the sign-in pages to the app, since there are no accounts", () => {
    expect(pageAccess({ ...demoSite, path: "/login" })).toEqual({ redirect: "/tr" });
    expect(pageAccess({ ...demoSite, path: "/signup" })).toEqual({ redirect: "/tr" });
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
