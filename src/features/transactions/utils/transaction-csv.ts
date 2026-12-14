import type { Category } from "@/features/categories/schemas/category.schema";
import { parseCalendarDate, type CalendarDate } from "@/lib/finance/calendar-date";
import { formatMoneyInput } from "@/lib/finance/format";
import { parseMoney } from "@/lib/finance/money";
import { CsvError, escapeFormula, parseCsv, toCsv, unescapeFormula } from "@/lib/csv/csv";
import {
  createTransactionSchema,
  type CreateTransactionInput,
  type Transaction,
} from "../schemas/transaction.schema";

export const CSV_COLUMNS = [
  "Date",
  "Type",
  "Category",
  "Title",
  "Amount",
  "Note",
] as const;
type Column = (typeof CSV_COLUMNS)[number];
const REQUIRED: readonly Column[] = ["Date", "Type", "Category", "Title", "Amount"];

export const MAX_IMPORT_ROWS = 1000;

/**
 * One row per transaction, newest first as given. Amounts are positive with
 * a dot ("1250.50") and the type says which way the money went, so no cell
 * ever starts with a minus sign. Free text is protected against formulas.
 */
export function transactionsToCsv(
  transactions: readonly Transaction[],
  categoryName: (id: string) => string,
): string {
  return toCsv([
    CSV_COLUMNS,
    ...transactions.map((t) => [
      t.date,
      t.type,
      escapeFormula(categoryName(t.categoryId)),
      escapeFormula(t.title),
      formatMoneyInput(t.amount),
      escapeFormula(t.note ?? ""),
    ]),
  ]);
}

export type CsvRowError = { line: number; column: Column | null; message: string };
export type CsvValidRow = { line: number; input: CreateTransactionInput };
export type CsvImport =
  | { ok: true; valid: CsvValidRow[]; errors: CsvRowError[] }
  | { ok: false; error: string };

const fail = (error: string): CsvImport => ({ ok: false, error });

/**
 * Reads a transactions file into rows ready to send and a report of every
 * problem, by line and column. One bad row never hides the others: each is
 * checked on its own and all of its problems are listed.
 */
export function readTransactionsCsv(
  text: string,
  context: {
    categories: readonly Category[];
    accountId: string;
    /** Other names a category may appear under (another language's). */
    aliases?: (category: Category) => (string | undefined)[];
  },
): CsvImport {
  let rows;
  try {
    rows = parseCsv(text);
  } catch (error) {
    if (error instanceof CsvError) return fail(`Line ${error.line}: ${error.message}.`);
    throw error;
  }
  const [header, ...data] = rows;
  if (!header) return fail("The file is empty.");
  if (data.length === 0) return fail("The file has a header but no transactions.");
  if (data.length > MAX_IMPORT_ROWS) {
    return fail(`Import at most ${MAX_IMPORT_ROWS} transactions at a time.`);
  }

  // Columns are found by name, in any order and any letter case.
  const index = new Map<Column, number>();
  header.cells.forEach((cell, i) => {
    const column = CSV_COLUMNS.find((c) => c.toLowerCase() === cell.trim().toLowerCase());
    if (column && !index.has(column)) index.set(column, i);
  });
  const missing = REQUIRED.filter((c) => !index.has(c));
  if (missing.length > 0) {
    return fail(
      `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Expected ${CSV_COLUMNS.join(", ")}.`,
    );
  }

  const byKey = new Map<string, Category>();
  for (const c of context.categories) {
    byKey.set(c.id.toLowerCase(), c);
    byKey.set(c.name.toLowerCase(), c);
    for (const alias of context.aliases?.(c) ?? []) {
      if (alias) byKey.set(alias.toLowerCase(), c);
    }
  }

  const valid: CsvValidRow[] = [];
  const errors: CsvRowError[] = [];

  for (const { line, cells } of data) {
    const cell = (column: Column) => {
      const i = index.get(column);
      return i === undefined ? "" : unescapeFormula((cells[i] ?? "").trim());
    };
    const rowErrors: CsvRowError[] = [];
    const problem = (column: Column, message: string) =>
      rowErrors.push({ line, column, message });

    let date: CalendarDate | undefined;
    try {
      date = parseCalendarDate(cell("Date"));
    } catch {
      problem("Date", "Use a date like 2026-11-12");
    }

    const typeText = cell("Type").toUpperCase();
    const type = typeText === "INCOME" || typeText === "EXPENSE" ? typeText : undefined;
    if (!type) problem("Type", "Use INCOME or EXPENSE");

    const category = byKey.get(cell("Category").toLowerCase());
    if (!category) {
      problem(
        "Category",
        cell("Category")
          ? `Unknown category “${cell("Category")}”`
          : "Category is required",
      );
    } else if (type && category.type !== type) {
      problem(
        "Category",
        `${category.name} is ${category.type === "INCOME" ? "an income" : "an expense"} category`,
      );
    }

    let amount: number | undefined;
    try {
      amount = parseMoney(cell("Amount"));
      if (amount === 0) {
        problem("Amount", "Amount must be greater than zero");
        amount = undefined;
      }
    } catch {
      problem("Amount", "Use a positive amount like 1250.50");
    }

    const title = cell("Title");
    if (!title) problem("Title", "Title is required");
    else if (title.length > 80)
      problem("Title", "Title is too long (80 characters at most)");

    const note = cell("Note");
    if (note.length > 200) problem("Note", "Note is too long (200 characters at most)");

    const candidate = {
      accountId: context.accountId,
      currency: "TRY",
      type,
      categoryId: category?.id,
      title,
      note: note === "" ? undefined : note,
      amount,
      date,
    };

    if (rowErrors.length === 0) {
      // Last line of defence: the same schema the API applies.
      const parsed = createTransactionSchema.safeParse(candidate);
      if (parsed.success) {
        valid.push({ line, input: parsed.data });
        continue;
      }
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "");
        const column = CSV_COLUMNS.find((c) => c.toLowerCase() === field) ?? null;
        rowErrors.push({ line, column, message: issue.message });
      }
    }
    errors.push(...rowErrors);
  }

  return { ok: true, valid, errors };
}
