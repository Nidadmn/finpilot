import { isServer, QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/api-client";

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

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data is fresh for 30 s: switching tabs or remounting does not refetch.
        staleTime: 30_000,
        retry: shouldRetry,
      },
    },
  });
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
