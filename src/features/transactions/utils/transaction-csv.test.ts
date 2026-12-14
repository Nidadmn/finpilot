import { describe, expect, it } from "vitest";
import { parseCalendarDate as d } from "@/lib/finance/calendar-date";
import { seedCategories, seedTransactions } from "@/mocks/data/seed";
import { createTransactionSchema, type Transaction } from "../schemas/transaction.schema";
import {
  MAX_IMPORT_ROWS,
  readTransactionsCsv,
  transactionsToCsv,
  type CsvImport,
} from "./transaction-csv";

const categoryName = (id: string) => seedCategories.find((c) => c.id === id)?.name ?? id;
const context = { categories: seedCategories, accountId: "acc_main" };
const read = (text: string) => readTransactionsCsv(text, context);
const HEADER = "Date,Type,Category,Title,Amount,Note";

function ok(result: CsvImport) {
  if (!result.ok) throw new Error(`expected rows, got: ${result.error}`);
  return result;
}

const tricky: Transaction = {
  id: "txn_x",
  accountId: "acc_main",
  categoryId: "food",
  title: '=HYPERLINK("http://evil.example","Click")',
  note: "-5 off, then +2",
  amount: 125050,
  currency: "TRY",
  type: "EXPENSE",
  date: d("2026-11-12"),
};

describe("transactionsToCsv", () => {
  it("writes a header, positive amounts with a dot and category names", () => {
    const csv = transactionsToCsv([seedTransactions[2]!], categoryName);
    expect(csv).toBe(
      "\uFEFFDate,Type,Category,Title,Amount,Note\r\n2026-10-05,EXPENSE,Groceries,Grocery Shopping,1850.50,\r\n",
    );
  });

  it("neutralizes text a spreadsheet would run as a formula", () => {
    const csv = transactionsToCsv([tricky], categoryName);
    expect(csv).toContain(`"'=HYPERLINK(""http://evil.example"",""Click"")"`);
    expect(csv).toContain(`"'-5 off, then +2"`);
  });

  it("round-trips: an exported file imports back to the same transactions", () => {
    const original = [...seedTransactions, tricky];
    const result = ok(read(transactionsToCsv(original, categoryName)));
    expect(result.errors).toEqual([]);
    // What the API would accept for each: no id, no recurring link.
    expect(result.valid.map((r) => r.input)).toEqual(
      original.map((t) => createTransactionSchema.parse(t)),
    );
  });
});

describe("readTransactionsCsv", () => {
  it("finds columns by name in any order and letter case, ignoring extras", () => {
    const result = ok(
      read(
        "amount,TITLE,extra,date,type,category\n250,Coffee,x,2026-11-12,expense,restaurants\n",
      ),
    );
    expect(result.valid).toEqual([
      {
        line: 2,
        input: {
          accountId: "acc_main",
          currency: "TRY",
          type: "EXPENSE",
          categoryId: "restaurants",
          title: "Coffee",
          amount: 25000,
          date: "2026-11-12",
        },
      },
    ]);
  });

  it("accepts a category by id or name and a comma as decimal separator", () => {
    const result = ok(read(`${HEADER}\n2026-11-12,INCOME,salary,Pay,"1250,50",\n`));
    expect(result.valid[0]?.input).toMatchObject({
      categoryId: "salary",
      amount: 125050,
    });
  });

  it("reports every problem of every row, by line and column", () => {
    const text = [
      HEADER,
      "2026-11-12,EXPENSE,Groceries,Fine,10,",
      "2026-02-30,EXPENSE,Groceries,Bad date,10,",
      "2026-11-12,TRANSFER,Nope,,-5,",
      "2026-11-12,INCOME,Groceries,Wrong side,0,",
      `2026-11-12,EXPENSE,Groceries,${"x".repeat(81)},1.005,`,
    ].join("\n");
    const result = ok(read(text));

    expect(result.valid.map((r) => r.line)).toEqual([2]);
    expect(result.errors).toEqual([
      { line: 3, column: "Date", message: "Use a date like 2026-11-12" },
      { line: 4, column: "Type", message: "Use INCOME or EXPENSE" },
      { line: 4, column: "Category", message: "Unknown category “Nope”" },
      { line: 4, column: "Amount", message: "Use a positive amount like 1250.50" },
      { line: 4, column: "Title", message: "Title is required" },
      { line: 5, column: "Category", message: "Groceries is an expense category" },
      { line: 5, column: "Amount", message: "Amount must be greater than zero" },
      { line: 6, column: "Amount", message: "Use a positive amount like 1250.50" },
      { line: 6, column: "Title", message: "Title is too long (80 characters at most)" },
    ]);
  });

  it("counts lines inside quoted fields, so reports point at the real line", () => {
    const text = `${HEADER}\n2026-11-12,EXPENSE,Groceries,Shop,10,"a note\nover two lines"\nbad,EXPENSE,Groceries,X,10,\n`;
    expect(ok(read(text)).errors).toEqual([
      { line: 4, column: "Date", message: "Use a date like 2026-11-12" },
    ]);
  });

  it.each([
    ["", "The file is empty."],
    [`${HEADER}\n`, "The file has a header but no transactions."],
    [
      "Date,Title\n2026-11-12,x\n",
      "Missing columns: Type, Category, Amount. Expected Date, Type, Category, Title, Amount, Note.",
    ],
    [
      `${HEADER}\n2026-11-12,EXPENSE,"Groceries,X,1,\n`,
      "Line 2: A quoted field is never closed.",
    ],
  ])("rejects the whole file %j", (text, error) => {
    expect(read(text)).toEqual({ ok: false, error });
  });

  it(`refuses more than ${MAX_IMPORT_ROWS} rows`, () => {
    const row = "2026-11-12,EXPENSE,Groceries,X,1,";
    const text = [HEADER, ...Array.from({ length: MAX_IMPORT_ROWS + 1 }, () => row)].join(
      "\n",
    );
    expect(read(text)).toMatchObject({ ok: false });
    const atLimit = [HEADER, ...Array.from({ length: MAX_IMPORT_ROWS }, () => row)].join(
      "\n",
    );
    expect(ok(read(atLimit)).valid).toHaveLength(MAX_IMPORT_ROWS);
  });
});
