import type { Account } from "@/features/accounts/schemas/account.schema";
import type { Budget } from "@/features/budgets/schemas/budget.schema";
import type { Category } from "@/features/categories/schemas/category.schema";
import type { Goal } from "@/features/goals/schemas/goal.schema";
import type { Recurring } from "@/features/recurring/schemas/recurring.schema";
import type { Transaction } from "@/features/transactions/schemas/transaction.schema";
import type { CalendarDate } from "@/lib/finance/calendar-date";

/** One user's list of records. Every method only ever sees that user's data. */
export type Repo<T extends { id: string }> = {
  all: () => Promise<T[]>;
  find: (id: string) => Promise<T | undefined>;
  insert: (item: T) => Promise<T>;
  /** Undefined when there is no such record (for this user). */
  replace: (id: string, item: T) => Promise<T | undefined>;
  remove: (id: string) => Promise<boolean>;
};

/**
 * Everything the API needs from storage. The demo keeps it in the browser,
 * the server in Postgres; the routes cannot tell the difference.
 */
export type FinanceStore = {
  /** The calendar day the API judges "now" by. */
  today: () => CalendarDate;
  newId: (prefix: string) => string;
  accounts: () => Promise<Account[]>;
  categories: () => Promise<Category[]>;
  transactions: Repo<Transaction>;
  budgets: Repo<Budget>;
  goals: Repo<Goal>;
  recurring: Repo<Recurring>;
  /** Runs `work` so that either all of its writes happen or none do. */
  atomic: <R>(work: (store: FinanceStore) => Promise<R>) => Promise<R>;
};
