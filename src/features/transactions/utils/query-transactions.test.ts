import { describe, expect, it } from "vitest";
import { parseCalendarDate } from "@/lib/finance/calendar-date";
import type { Transaction, TransactionType } from "../schemas/transaction.schema";
import { transactionQuerySchema } from "../schemas/transaction-query.schema";
import { queryTransactions } from "./query-transactions";

function tx(
  id: string,
  date: string,
  type: TransactionType,
  categoryId: string,
  title: string,
): Transaction {
  return {
    id,
    accountId: "acc_main",
    categoryId,
    title,
    amount: 1000,
    currency: "TRY",
    type,
    date: parseCalendarDate(date),
  };
}

// Deliberately unordered, so sorting is actually exercised.
const all = [
  tx("c", "2026-11-12", "EXPENSE", "food", "Grocery Shopping"),
  tx("a", "2026-10-31", "EXPENSE", "food", "Late Groceries"),
  tx("e", "2026-11-30", "EXPENSE", "restaurants", "Dinner"),
  tx("b", "2026-11-01", "INCOME", "salary", "Salary"),
  tx("d", "2026-11-12", "EXPENSE", "transport", "Metro"),
];

const base = transactionQuerySchema.parse({});
const ids = (query: Partial<typeof base>) =>
  queryTransactions(all, { ...base, ...query }).data.map((t) => t.id);

describe("transactionQuerySchema", () => {
  it("applies defaults", () => {
    expect(transactionQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 10 });
  });

  it("coerces query string numbers", () => {
    const parsed = transactionQuerySchema.parse({ page: "2", pageSize: "5" });
    expect(parsed).toMatchObject({ page: 2, pageSize: 5 });
  });

  it.each([
    { page: "0" },
    { pageSize: "0" },
    { pageSize: "101" },
    { type: "TRANSFER" },
    { startDate: "2026-02-30" },
    { startDate: "2026-11-30", endDate: "2026-11-01" },
  ])("rejects %j", (input) => {
    expect(transactionQuerySchema.safeParse(input).success).toBe(false);
  });
});

describe("queryTransactions", () => {
  it("sorts newest first and breaks date ties by id", () => {
    expect(ids({})).toEqual(["e", "d", "c", "b", "a"]);
  });

  it("filters by type", () => {
    expect(ids({ type: "EXPENSE" })).toEqual(["e", "d", "c", "a"]);
  });

  it("filters by category", () => {
    expect(ids({ categoryId: "food" })).toEqual(["c", "a"]);
  });

  it("includes both ends of the date range and excludes the neighbours", () => {
    const range = transactionQuerySchema.parse({
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    });
    expect(ids({ startDate: range.startDate, endDate: range.endDate })).toEqual([
      "e",
      "d",
      "c",
      "b",
    ]);
  });

  it("supports an open-ended range", () => {
    const { startDate } = transactionQuerySchema.parse({ startDate: "2026-11-12" });
    expect(ids({ startDate })).toEqual(["e", "d", "c"]);
  });

  it("searches titles case-insensitively", () => {
    expect(ids({ search: "GROCER" })).toEqual(["c", "a"]);
  });

  it("combines filters", () => {
    const { startDate } = transactionQuerySchema.parse({ startDate: "2026-11-01" });
    expect(ids({ type: "EXPENSE", categoryId: "food", startDate })).toEqual(["c"]);
  });

  it("returns an empty page, not an error, when nothing matches", () => {
    const result = queryTransactions(all, { ...base, search: "nothing like this" });
    expect(result).toEqual({ data: [], meta: { page: 1, pageSize: 10, total: 0 } });
  });

  it("paginates and reports the total of the filtered set", () => {
    expect(ids({ pageSize: 2, page: 1 })).toEqual(["e", "d"]);
    expect(ids({ pageSize: 2, page: 3 })).toEqual(["a"]);
    expect(queryTransactions(all, { ...base, pageSize: 2 }).meta.total).toBe(5);
  });

  it("returns no rows past the last page but keeps the true total", () => {
    const result = queryTransactions(all, { ...base, pageSize: 2, page: 4 });
    expect(result.data).toEqual([]);
    expect(result.meta.total).toBe(5);
  });

  it("does not mutate its input", () => {
    const before = all.map((t) => t.id);
    queryTransactions(all, base);
    expect(all.map((t) => t.id)).toEqual(before);
  });
});
