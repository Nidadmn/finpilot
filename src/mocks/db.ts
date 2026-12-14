import { budgetSchema } from "@/features/budgets/schemas/budget.schema";
import {
  transactionSchema,
  type Transaction,
} from "@/features/transactions/schemas/transaction.schema";
import { toCalendarDate, toMonthKey } from "@/lib/finance/calendar-date";
import { createCollection } from "./collection";
import { anchorToMonth } from "./data/demo";
import { seedAccounts, seedBudgets, seedCategories, seedTransactions } from "./data/seed";

/** Today, or a fixed day in tests so results never depend on the calendar. */
export function demoToday() {
  return process.env.VITEST
    ? toCalendarDate(new Date(2026, 10, 14))
    : toCalendarDate(new Date());
}

/**
 * Tests use the fixed seed. The live demo shifts it to the current month,
 * so "this month" always has data.
 */
function initialTransactions(): Transaction[] {
  if (process.env.VITEST) return [...seedTransactions];
  return anchorToMonth(seedTransactions, toMonthKey(demoToday()));
}

const collections = {
  transactions: createCollection(
    "finpilot:transactions:v1",
    transactionSchema,
    initialTransactions,
  ),
  budgets: createCollection("finpilot:budgets:v1", budgetSchema, () => [...seedBudgets]),
};

export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;

export const db = {
  accounts: { all: () => seedAccounts },
  categories: { all: () => seedCategories },
  ...collections,
  /** Back to the seed data. Tests call this after each case. */
  reset() {
    for (const collection of Object.values(collections)) collection.reset();
  },
};

export type Db = typeof db;
