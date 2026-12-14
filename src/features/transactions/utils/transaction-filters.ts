import { transactionQuerySchema } from "../schemas/transaction-query.schema";
import type { ListTransactionsParams } from "../services/transaction.service";

export type TransactionFilters = ListTransactionsParams;
export type TransactionFiltersPatch = {
  [K in keyof TransactionFilters]?: TransactionFilters[K];
};

const FILTER_KEYS = [
  "type",
  "categoryId",
  "startDate",
  "endDate",
  "search",
  "page",
  "pageSize",
] as const;

const DEFAULTS = transactionQuerySchema.parse({});

/** Drops undefined values and values equal to the API defaults. */
function compact(filters: TransactionFilters): TransactionFilters {
  const result: Record<string, unknown> = {};
  for (const key of FILTER_KEYS) {
    const value = filters[key];
    if (value === undefined) continue;
    if (key === "page" && value === DEFAULTS.page) continue;
    if (key === "pageSize" && value === DEFAULTS.pageSize) continue;
    result[key] = value;
  }
  return result as TransactionFilters;
}

/**
 * Reads filters from the URL. Invalid fields are dropped one by one rather
 * than rejecting the whole URL: a hand-edited page=abc should not also wipe
 * the user's category filter.
 */
export function parseFilters(searchParams: URLSearchParams): TransactionFilters {
  const raw: Record<string, string> = {};
  for (const key of FILTER_KEYS) {
    const value = searchParams.get(key);
    if (value !== null && value !== "") raw[key] = value;
  }

  for (;;) {
    const result = transactionQuerySchema.safeParse(raw);
    if (result.success) return compact(result.data);

    const invalid = result.error.issues
      .map((issue) => String(issue.path[0]))
      .filter((key) => key in raw);
    if (invalid.length === 0) return {};
    for (const key of invalid) delete raw[key];
  }
}

/** Writes filters back to a query string in a stable order, without defaults. */
export function toSearchString(filters: TransactionFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(compact(filters))) {
    params.set(key, String(value));
  }
  return params.toString();
}

/**
 * Applies a change. Any change other than the page itself sends the user back
 * to page 1, because page 3 of the old result means nothing for the new one.
 */
export function updateFilters(
  current: TransactionFilters,
  patch: TransactionFiltersPatch,
): TransactionFilters {
  const next: Record<string, unknown> = { ...current, ...patch };
  const changesMoreThanPage = Object.keys(patch).some((key) => key !== "page");
  if (changesMoreThanPage && !("page" in patch)) delete next.page;
  return compact(next as TransactionFilters);
}

/** True when the user narrowed the list (paging alone does not count). */
export function hasActiveFilters(filters: TransactionFilters): boolean {
  return (["type", "categoryId", "startDate", "endDate", "search"] as const).some(
    (key) => filters[key] !== undefined,
  );
}
