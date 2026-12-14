import { isServer, MutationCache, QueryClient, type Query } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/api-client";

/** The kinds of server data the app caches. A query key starts with one. */
export type DataDomain =
  "transactions" | "categories" | "budgets" | "goals" | "recurring";

declare module "@tanstack/react-query" {
  interface Register {
    /** Domains a query is derived from besides its own (e.g. budget usage <- transactions). */
    queryMeta: { dependsOn?: readonly DataDomain[] };
    /** Domains a mutation changes. Every query depending on them is refetched. */
    mutationMeta: { affects?: readonly DataDomain[] };
  }
}

const MAX_RETRIES = 2;

/**
 * Retry only what can succeed on a second try. A 4xx means the request itself
 * is wrong (bad query, not found), so repeating it just delays the error.
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  if (error instanceof ApiError) {
    if (error.kind === "invalid-response") return false;
    if (error.kind === "http" && error.status < 500) return false;
  }
  return true;
}

/** A query depends on the domain its key starts with, plus any it declares. */
export function queryDomains(query: Pick<Query, "queryKey" | "meta">): string[] {
  return [String(query.queryKey[0]), ...(query.meta?.dependsOn ?? [])];
}

export function makeQueryClient(): QueryClient {
  const queryClient: QueryClient = new QueryClient({
    // One place decides what to refresh after a write: features declare what
    // they change and what they read, and never need to know about each other.
    // Runs on success and failure alike (a failed write may still have partly
    // applied, and an optimistic update must be reconciled). The mutation
    // stays pending until the refetch is done.
    mutationCache: new MutationCache({
      onSettled: (_data, _error, _variables, _result, mutation) => {
        const affects = mutation.meta?.affects;
        if (!affects?.length) return;
        return queryClient.invalidateQueries({
          predicate: (query) =>
            queryDomains(query).some((d) => affects.includes(d as DataDomain)),
        });
      },
    }),
    defaultOptions: {
      queries: {
        // Data is fresh for 30 s: switching tabs or remounting does not refetch.
        staleTime: 30_000,
        retry: shouldRetry,
      },
    },
  });
  return queryClient;
}

let browserQueryClient: QueryClient | undefined;

/**
 * One client per browser session, but a fresh one per server render, so data
 * never leaks between users' requests on the server.
 */
export function getQueryClient(): QueryClient {
  if (isServer) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
