import type { z } from "zod";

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

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Every stored demo collection starts with this; the theme choice does not. */
export const DEMO_STORAGE_PREFIX = "finpilot:data:";

export type Collection<T extends { id: string }> = {
  all: () => readonly T[];
  find: (id: string) => T | undefined;
  insert: (item: T) => T;
  replace: (id: string, item: T) => T | undefined;
  remove: (id: string) => boolean;
  reset: () => void;
};

/**
 * One persisted list of records. Stored data is untrusted like any input: a
 * stale or hand-edited value fails the schema and falls back to the seed.
 */
export function createCollection<S extends z.ZodType<{ id: string }>>(
  key: string,
  schema: S,
  initial: () => z.output<S>[],
): Collection<z.output<S>> {
  type T = z.output<S>;
  const listSchema = schema.array();

  function load(): T[] {
    const raw = storage()?.getItem(key);
    if (raw) {
      const parsed = listSchema.safeParse(safeJson(raw));
      if (parsed.success) return parsed.data;
    }
    return initial();
  }

  let items: T[] = load();
  const save = () => storage()?.setItem(key, JSON.stringify(items));

  return {
    all: () => items,
    find: (id) => items.find((item) => item.id === id),
    insert(item) {
      items = [...items, item];
      save();
      return item;
    },
    replace(id, item) {
      if (!items.some((existing) => existing.id === id)) return undefined;
      items = items.map((existing) => (existing.id === id ? item : existing));
      save();
      return item;
    },
    remove(id) {
      const before = items.length;
      items = items.filter((item) => item.id !== id);
      save();
      return items.length < before;
    },
    reset() {
      items = initial();
      storage()?.removeItem(key);
    },
  };
}
