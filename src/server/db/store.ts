import { and, eq, inArray } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import type { Account } from "@/features/accounts/schemas/account.schema";
import { budgetSchema, type Budget } from "@/features/budgets/schemas/budget.schema";
import { defaultCategories } from "@/features/categories/default-categories";
import { goalSchema, type Goal } from "@/features/goals/schemas/goal.schema";
import {
  recurringSchema,
  type Recurring,
} from "@/features/recurring/schemas/recurring.schema";
import {
  transactionSchema,
  type Transaction,
} from "@/features/transactions/schemas/transaction.schema";
import { DEFAULT_ACCOUNT_ID } from "@/features/transactions/utils/form-mapping";
import type { CalendarDate } from "@/lib/finance/calendar-date";
import type { FinanceStore, Repo } from "../api/store";
import type { Database } from "./client";
import * as t from "./schema";

/** Database NULL is a missing optional field in the API's shapes. */
function withoutNulls<T extends Record<string, unknown>>(row: T) {
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null));
}

/** Optional fields that are absent must overwrite old values with NULL. */
const orNull = <T>(value: T | undefined) => value ?? null;

type OwnedTable = PgTable & {
  id: AnyPgColumn;
  userId: AnyPgColumn;
};

/**
 * A repo over one table. Every statement is filtered by the user id, so a
 * record of another user is "not found", never read or changed.
 */
function ownedRepo<T extends { id: string }, Row extends Record<string, unknown>>(
  db: Database,
  userId: string,
  table: OwnedTable,
  toItem: (row: Row) => T,
  toRow: (item: T) => Record<string, unknown>,
): Repo<T> {
  const owns = (id: string) => and(eq(table.id, id), eq(table.userId, userId));
  return {
    async all() {
      const rows = await db.select().from(table).where(eq(table.userId, userId));
      return (rows as Row[]).map(toItem);
    },
    async find(id) {
      const [row] = await db.select().from(table).where(owns(id));
      return row ? toItem(row as Row) : undefined;
    },
    async insert(item) {
      await db.insert(table).values({ ...toRow(item), id: item.id, userId });
      return item;
    },
    async replace(id, item) {
      const updated = await db
        .update(table)
        .set(toRow(item))
        .where(owns(id))
        .returning({ id: table.id });
      return updated.length > 0 ? item : undefined;
    },
    async remove(id) {
      const removed = await db.delete(table).where(owns(id)).returning({ id: table.id });
      return removed.length > 0;
    },
  };
}

function transactionRepo(db: Database, userId: string) {
  return ownedRepo<Transaction, typeof t.transactions.$inferSelect>(
    db,
    userId,
    t.transactions,
    (row) => transactionSchema.parse(withoutNulls(row)),
    (item) => ({
      accountId: item.accountId,
      categoryId: item.categoryId,
      title: item.title,
      note: orNull(item.note),
      amount: item.amount,
      currency: item.currency,
      type: item.type,
      date: item.date,
      recurringId: orNull(item.recurringId),
    }),
  );
}

function budgetRepo(db: Database, userId: string) {
  return ownedRepo<Budget, typeof t.budgets.$inferSelect>(
    db,
    userId,
    t.budgets,
    (row) => budgetSchema.parse(row),
    (item) => ({ categoryId: item.categoryId, monthlyLimit: item.monthlyLimit }),
  );
}

function recurringRepo(db: Database, userId: string) {
  return ownedRepo<Recurring, typeof t.recurring.$inferSelect>(
    db,
    userId,
    t.recurring,
    (row) => recurringSchema.parse(withoutNulls(row)),
    (item) => ({
      title: item.title,
      type: item.type,
      categoryId: item.categoryId,
      amount: item.amount,
      frequency: item.frequency,
      interval: item.interval,
      startDate: item.startDate,
      endDate: orNull(item.endDate),
      paidThrough: orNull(item.paidThrough),
    }),
  );
}

function goalRows(db: Database, userId: string) {
  return ownedRepo<Omit<Goal, "contributions">, typeof t.goals.$inferSelect>(
    db,
    userId,
    t.goals,
    (row) => goalSchema.omit({ contributions: true }).parse(withoutNulls(row)),
    (item) => ({
      name: item.name,
      targetAmount: item.targetAmount,
      targetDate: orNull(item.targetDate),
      createdOn: item.createdOn,
    }),
  );
}

async function saveContributions(db: Database, goal: Goal) {
  await db.delete(t.goalContributions).where(eq(t.goalContributions.goalId, goal.id));
  if (goal.contributions.length === 0) return;
  await db.insert(t.goalContributions).values(
    goal.contributions.map((c) => ({
      id: c.id,
      goalId: goal.id,
      amount: c.amount,
      date: c.date,
    })),
  );
}

/** Goals and their contributions live in two tables but move as one record. */
function goalRepo(db: Database, userId: string): Repo<Goal> {
  const rows = goalRows(db, userId);

  async function withContributions(list: Omit<Goal, "contributions">[]) {
    if (list.length === 0) return [];
    const contributions = await db
      .select()
      .from(t.goalContributions)
      .where(
        inArray(
          t.goalContributions.goalId,
          list.map((goal) => goal.id),
        ),
      );
    return list.map((goal) =>
      goalSchema.parse({
        ...goal,
        contributions: contributions
          .filter((c) => c.goalId === goal.id)
          .map(({ id, amount, date }) => ({ id, amount, date }))
          .sort((a, b) =>
            a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1,
          ),
      }),
    );
  }

  return {
    all: async () => withContributions(await rows.all()),
    async find(id) {
      const goal = await rows.find(id);
      return goal ? (await withContributions([goal]))[0] : undefined;
    },
    insert: (goal) =>
      db.transaction(async (tx) => {
        await goalRows(tx, userId).insert(goal);
        await saveContributions(tx, goal);
        return goal;
      }),
    replace: (id, goal) =>
      db.transaction(async (tx) => {
        // Only the owner's goal is updated; only then are its contributions touched.
        if (!(await goalRows(tx, userId).replace(id, goal))) return undefined;
        await saveContributions(tx, { ...goal, id });
        return goal;
      }),
    // Contributions go with the goal (ON DELETE CASCADE).
    remove: (id) => rows.remove(id),
  };
}

/** A bank account is not stored yet: every user has one main account. */
const defaultAccounts = (): Account[] => [
  {
    id: DEFAULT_ACCOUNT_ID,
    name: "Main Account",
    type: "CHECKING",
    currency: "TRY",
    initialBalance: 0,
  },
];

export type DatabaseStoreOptions = {
  userId: string;
  today: () => CalendarDate;
};

/** The API's store for one signed-in user, backed by Postgres. */
export function createDatabaseStore(
  db: Database,
  options: DatabaseStoreOptions,
): FinanceStore {
  const { userId, today } = options;
  return {
    today,
    newId: (prefix) => `${prefix}_${crypto.randomUUID()}`,
    accounts: async () => defaultAccounts(),
    categories: async () => [...defaultCategories],
    transactions: transactionRepo(db, userId),
    budgets: budgetRepo(db, userId),
    goals: goalRepo(db, userId),
    recurring: recurringRepo(db, userId),
    atomic: (work) => db.transaction((tx) => work(createDatabaseStore(tx, options))),
  };
}
