import type { FinanceStore } from "./store";

export type RouteContext = {
  request: Request;
  params: Record<string, string>;
  store: FinanceStore;
};

export type Route = {
  method: "GET" | "POST" | "PUT" | "DELETE";
  /** Path with `:name` segments, e.g. "/api/goals/:id/contributions". */
  path: string;
  handle: (context: RouteContext) => Promise<Response>;
};

export const route = (
  method: Route["method"],
  path: string,
  handle: Route["handle"],
): Route => ({ method, path, handle });
