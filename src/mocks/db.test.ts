// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { seedBudgets, seedTransactions } from "./data/seed";

const KEY = "finpilot:data:transactions:v1";

/** db reads storage when the module loads, so each case imports a fresh copy. */
async function freshDb() {
  vi.resetModules();
  return (await import("./db")).db;
}

afterEach(() => localStorage.clear());

describe("db persistence", () => {
  it("starts from the seed when nothing is stored", async () => {
    const db = await freshDb();
    expect(db.transactions.all()).toHaveLength(seedTransactions.length);
  });

  it("keeps changes across a reload", async () => {
    const first = await freshDb();
    first.transactions.remove("txn_001");

    const reloaded = await freshDb();
    expect(reloaded.transactions.find("txn_001")).toBeUndefined();
    expect(reloaded.transactions.all()).toHaveLength(seedTransactions.length - 1);
  });

  it.each([
    ["not JSON", "{oops"],
    ["the wrong shape", JSON.stringify([{ id: "x", amount: 12.5 }])],
  ])("falls back to the seed when storage holds %s", async (_, raw) => {
    localStorage.setItem(KEY, raw);
    const db = await freshDb();
    expect(db.transactions.all()).toHaveLength(seedTransactions.length);
  });

  it("keeps budgets across a reload too, in their own key", async () => {
    const first = await freshDb();
    first.budgets.remove("bud_food");
    expect(localStorage.getItem("finpilot:data:budgets:v1")).not.toBeNull();

    const reloaded = await freshDb();
    expect(reloaded.budgets.all()).toHaveLength(seedBudgets.length - 1);
    expect(reloaded.transactions.all()).toHaveLength(seedTransactions.length);
  });

  it("reset puts every collection back to the seed and clears storage", async () => {
    const db = await freshDb();
    db.transactions.remove("txn_001");
    db.budgets.remove("bud_food");

    db.reset();

    expect(db.transactions.all()).toHaveLength(seedTransactions.length);
    expect(db.budgets.all()).toHaveLength(seedBudgets.length);
    expect(localStorage.length).toBe(0);
  });
});
