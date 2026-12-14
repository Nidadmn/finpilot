import type { FinanceStore, Repo } from "@/server/api/store";
import type { Collection } from "./collection";
import { db, demoToday, newId } from "./db";

function repo<T extends { id: string }>(collection: Collection<T>): Repo<T> {
  return {
    all: async () => [...collection.all()],
    find: async (id) => collection.find(id),
    insert: async (item) => collection.insert(item),
    replace: async (id, item) => collection.replace(id, item),
    remove: async (id) => collection.remove(id),
  };
}

/**
 * The demo's store: the browser's localStorage (memory in tests). Writes are
 * synchronous and checked before they start, so `atomic` has nothing to undo.
 */
export const demoStore: FinanceStore = {
  today: demoToday,
  newId,
  accounts: async () => [...db.accounts.all()],
  categories: async () => [...db.categories.all()],
  transactions: repo(db.transactions),
  budgets: repo(db.budgets),
  goals: repo(db.goals),
  recurring: repo(db.recurring),
  atomic: (work) => work(demoStore),
};
