import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Goal } from "@/features/goals/schemas/goal.schema";
import type { Recurring } from "@/features/recurring/schemas/recurring.schema";
import type { Transaction } from "@/features/transactions/schemas/transaction.schema";
import { parseCalendarDate } from "@/lib/finance/calendar-date";
import { createLocalDatabase, type Database } from "./client";
import * as t from "./schema";
import { createDatabaseStore } from "./store";

const today = () => parseCalendarDate("2026-11-14");
let db: Database;

beforeAll(async () => {
  db = await createLocalDatabase(); // in memory, every migration applied
}, 60_000);

beforeEach(async () => {
  await db.delete(t.user); // cascades to every owned row
  await db.insert(t.user).values([
    { id: "alice", name: "Alice", email: "alice@example.com" },
    { id: "bob", name: "Bob", email: "bob@example.com" },
  ]);
});

const storeFor = (userId: string) => createDatabaseStore(db, { userId, today });

const txn = (id: string, extra: Partial<Transaction> = {}): Transaction => ({
  id,
  accountId: "acc_main",
  categoryId: "food",
  title: "Groceries",
  amount: 125050,
  currency: "TRY",
  type: "EXPENSE",
  date: parseCalendarDate("2026-10-31"),
  ...extra,
});

describe("transactions", () => {
  it("round-trips a record, keeping money in kuruş and the calendar day exact", async () => {
    const alice = storeFor("alice");
    await alice.transactions.insert(txn("t1", { note: "Weekly shop" }));
    expect(await alice.transactions.find("t1")).toEqual(
      txn("t1", { note: "Weekly shop" }),
    );
  });

  it("reads a missing optional field as absent, not null", async () => {
    const alice = storeFor("alice");
    await alice.transactions.insert(txn("t1"));
    const found = await alice.transactions.find("t1");
    expect(found).not.toHaveProperty("note");
    expect(found).not.toHaveProperty("recurringId");
  });

  it("clears an optional field that a replacement leaves out", async () => {
    const alice = storeFor("alice");
    await alice.transactions.insert(txn("t1", { note: "old" }));
    await alice.transactions.replace("t1", txn("t1", { title: "Market" }));
    expect(await alice.transactions.find("t1")).toEqual(txn("t1", { title: "Market" }));
  });

  it("stores amounts beyond 32 bits", async () => {
    const alice = storeFor("alice");
    await alice.transactions.insert(txn("t1", { amount: 9_000_000_000_00 }));
    expect((await alice.transactions.find("t1"))?.amount).toBe(9_000_000_000_00);
  });
});

describe("ownership", () => {
  beforeEach(async () => {
    await storeFor("alice").transactions.insert(txn("t1"));
  });

  it("lists only the user's own records", async () => {
    expect(await storeFor("bob").transactions.all()).toEqual([]);
    expect(await storeFor("alice").transactions.all()).toHaveLength(1);
  });

  it("treats another user's record as not found", async () => {
    const bob = storeFor("bob");
    expect(await bob.transactions.find("t1")).toBeUndefined();
    expect(
      await bob.transactions.replace("t1", txn("t1", { amount: 1 })),
    ).toBeUndefined();
    expect(await bob.transactions.remove("t1")).toBe(false);
    // Untouched for the owner.
    expect(await storeFor("alice").transactions.find("t1")).toEqual(txn("t1"));
  });

  it("deletes a user's data with the user", async () => {
    await db.delete(t.user).where((await import("drizzle-orm")).eq(t.user.id, "alice"));
    expect(await db.select().from(t.transactions)).toEqual([]);
  });
});

describe("goals", () => {
  const goal: Goal = {
    id: "g1",
    name: "Holiday",
    targetAmount: 3_000_000,
    targetDate: parseCalendarDate("2027-06-30"),
    createdOn: parseCalendarDate("2026-09-01"),
    contributions: [
      { id: "c2", amount: 20_000, date: parseCalendarDate("2026-10-01") },
      { id: "c1", amount: 10_000, date: parseCalendarDate("2026-09-15") },
    ],
  };

  it("saves contributions with the goal and returns them oldest first", async () => {
    const alice = storeFor("alice");
    await alice.goals.insert(goal);
    const found = await alice.goals.find("g1");
    expect(found?.contributions.map((c) => c.id)).toEqual(["c1", "c2"]);
  });

  it("replaces the contribution list", async () => {
    const alice = storeFor("alice");
    await alice.goals.insert(goal);
    const extra = { id: "c3", amount: 5_000, date: parseCalendarDate("2026-11-01") };
    await alice.goals.replace("g1", {
      ...goal,
      targetDate: undefined,
      contributions: [...goal.contributions, extra],
    });
    const found = await alice.goals.find("g1");
    expect(found).not.toHaveProperty("targetDate");
    expect(found?.contributions).toHaveLength(3);
  });

  it("does not let another user rewrite a goal's contributions", async () => {
    await storeFor("alice").goals.insert(goal);
    const result = await storeFor("bob").goals.replace("g1", {
      ...goal,
      contributions: [],
    });
    expect(result).toBeUndefined();
    expect((await storeFor("alice").goals.find("g1"))?.contributions).toHaveLength(2);
  });

  it("removes contributions with their goal", async () => {
    const alice = storeFor("alice");
    await alice.goals.insert(goal);
    expect(await alice.goals.remove("g1")).toBe(true);
    expect(await db.select().from(t.goalContributions)).toEqual([]);
  });
});

describe("budgets and recurring payments", () => {
  it("allows one budget per category and user", async () => {
    const alice = storeFor("alice");
    await alice.budgets.insert({ id: "b1", categoryId: "food", monthlyLimit: 300_000 });
    await expect(
      alice.budgets.insert({ id: "b2", categoryId: "food", monthlyLimit: 100_000 }),
    ).rejects.toThrow();
    // Bob has his own budgets.
    await storeFor("bob").budgets.insert({
      id: "b3",
      categoryId: "food",
      monthlyLimit: 1,
    });
  });

  it("round-trips a recurring payment", async () => {
    const rent: Recurring = {
      id: "r1",
      title: "Rent",
      type: "EXPENSE",
      categoryId: "rent",
      amount: 1_200_000,
      frequency: "MONTHLY",
      interval: 1,
      startDate: parseCalendarDate("2026-01-31"),
      paidThrough: parseCalendarDate("2026-10-31"),
    };
    const alice = storeFor("alice");
    await alice.recurring.insert(rent);
    expect(await alice.recurring.find("r1")).toEqual(rent);
  });
});

describe("atomic", () => {
  it("keeps every write when the work succeeds", async () => {
    const alice = storeFor("alice");
    await alice.atomic(async (tx) => {
      await tx.transactions.insert(txn("t1"));
      await tx.transactions.insert(txn("t2"));
    });
    expect(await alice.transactions.all()).toHaveLength(2);
  });

  it("undoes every write when the work fails", async () => {
    const alice = storeFor("alice");
    await expect(
      alice.atomic(async (tx) => {
        await tx.transactions.insert(txn("t1"));
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(await alice.transactions.all()).toEqual([]);
  });
});

describe("createLocalDatabase", () => {
  it("creates a missing data folder, parents included, and keeps data across restarts", async () => {
    const { mkdtemp, rm } = await import("node:fs/promises");
    const { tmpdir } = await import("node:os");
    const path = await import("node:path");
    const root = await mkdtemp(path.join(tmpdir(), "finpilot-db-"));
    const dir = path.join(root, "nested", "pglite");
    try {
      const first = await createLocalDatabase(dir);
      await first.insert(t.user).values({ id: "u", name: "U", email: "u@example.com" });
      await first.$client.close();
      const second = await createLocalDatabase(dir);
      expect(await second.select().from(t.user)).toHaveLength(1);
      await second.$client.close();
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 60_000);
});
