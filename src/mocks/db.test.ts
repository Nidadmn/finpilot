// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { seedTransactions } from "./data/seed";

const KEY = "finpilot:transactions:v1";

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
});
