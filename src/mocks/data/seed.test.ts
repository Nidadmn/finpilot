import { describe, expect, it } from "vitest";
import { seedAccounts, seedCategories, seedTransactions } from "./seed";

describe("seed data integrity", () => {
  it("has unique transaction ids", () => {
    const ids = seedTransactions.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("references existing accounts", () => {
    const accountIds = new Set(seedAccounts.map((a) => a.id));
    for (const t of seedTransactions) expect(accountIds.has(t.accountId)).toBe(true);
  });

  it("references existing categories of the matching type", () => {
    const categories = new Map(seedCategories.map((c) => [c.id, c]));
    for (const t of seedTransactions) {
      expect(categories.get(t.categoryId)?.type).toBe(t.type);
    }
  });
});
