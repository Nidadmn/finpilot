import { budgetSchema } from "@/features/budgets/schemas/budget.schema";
import { goalSchema } from "@/features/goals/schemas/goal.schema";
import { recurringSchema } from "@/features/recurring/schemas/recurring.schema";
import { transactionSchema } from "@/features/transactions/schemas/transaction.schema";
import { toCalendarDate, toMonthKey } from "@/lib/finance/calendar-date";
import { createCollection } from "./collection";
import { anchorToMonth, monthShiftTo, shiftGoal, shiftRecurring } from "./data/demo";
import {
  seedAccounts,
  seedBudgets,
  seedCategories,
  seedGoals,
  seedRecurring,
  seedTransactions,
} from "./data/seed";

/** Today, or a fixed day in tests so results never depend on the calendar. */
export function demoToday() {
  return process.env.VITEST
    ? toCalendarDate(new Date(2026, 10, 14))
    : toCalendarDate(new Date());
}

/**
 * The live demo moves every seeded date by the same number of months, so
 * "this month" always has data and goal schedules stay meaningful. In tests
 * "today" is in the seed's latest month, so the shift is zero.
 */
const demoShift = () => monthShiftTo(seedTransactions, toMonthKey(demoToday()));

const collections = {
  transactions: createCollection("finpilot:transactions:v1", transactionSchema, () =>
    anchorToMonth(seedTransactions, toMonthKey(demoToday())),
  ),
  budgets: createCollection("finpilot:budgets:v1", budgetSchema, () => [...seedBudgets]),
  goals: createCollection("finpilot:goals:v1", goalSchema, () => {
    const shift = demoShift();
    return seedGoals.map((g) => shiftGoal(g, shift));
  }),
  recurring: createCollection("finpilot:recurring:v1", recurringSchema, () => {
    const shift = demoShift();
    return seedRecurring.map((r) => shiftRecurring(r, shift));
  }),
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
