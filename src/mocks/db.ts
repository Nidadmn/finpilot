import {
  transactionSchema,
  type Transaction,
} from "@/features/transactions/schemas/transaction.schema";
import { seedAccounts, seedCategories, seedTransactions } from "./data/seed";

const STORAGE_KEY = "finpilot:transactions:v1";

/**
 * In the browser the handlers run in the page, so the demo keeps changes in
 * localStorage and survives a reload. Elsewhere (tests) it is memory only.
 */
function storage(): Storage | undefined {
  try {
    return typeof window !== "undefined" ? window.localStorage : undefined;
  } catch {
    return undefined; // e.g. storage disabled by privacy settings
  }
}

function load(): Transaction[] {
  const raw = storage()?.getItem(STORAGE_KEY);
  if (raw) {
    // Stored data is untrusted too: a stale or hand-edited value falls back to the seed.
    const parsed = transactionSchema.array().safeParse(safeJson(raw));
    if (parsed.success) return parsed.data;
  }
  return [...seedTransactions];
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

let transactions: Transaction[] = load();

function save() {
  storage()?.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;

export const db = {
  accounts: { all: () => seedAccounts },
  categories: { all: () => seedCategories },
  transactions: {
    all: (): readonly Transaction[] => transactions,
    find: (id: string) => transactions.find((t) => t.id === id),
    insert(transaction: Transaction): Transaction {
      transactions = [...transactions, transaction];
      save();
      return transaction;
    },
    replace(id: string, transaction: Transaction): Transaction | undefined {
      if (!transactions.some((t) => t.id === id)) return undefined;
      transactions = transactions.map((t) => (t.id === id ? transaction : t));
      save();
      return transaction;
    },
    remove(id: string): boolean {
      const before = transactions.length;
      transactions = transactions.filter((t) => t.id !== id);
      save();
      return transactions.length < before;
    },
  },
  /** Back to the seed data. Tests call this after each case. */
  reset() {
    transactions = [...seedTransactions];
    storage()?.removeItem(STORAGE_KEY);
  },
};

export type Db = typeof db;
