import { errorBody } from "@/lib/api/api-error-body";
import { json, methodNotAllowed, notFound, unauthorized } from "./responses";
import type { Route } from "./route";
import { matchRoute } from "./router";
import type { FinanceStore } from "./store";

export type ApiHandlerOptions = {
  routes: readonly Route[];
  /** The signed-in user's id, or null. Must check the session, not trust input. */
  getUserId: (request: Request) => Promise<string | null>;
  storeFor: (userId: string) => Promise<FinanceStore>;
  onError?: (error: unknown) => void;
};

/**
 * The server's entry point for every /api request except /api/auth.
 * Nobody gets past it without a valid session, and each store only ever sees
 * the signed-in user's rows.
 */
export function createApiHandler(options: ApiHandlerOptions) {
  return async function handle(request: Request): Promise<Response> {
    try {
      const userId = await options.getUserId(request);
      if (!userId) return unauthorized();

      const { pathname } = new URL(request.url);
      const match = matchRoute(options.routes, request.method, pathname);
      if (match.kind === "not-found") return notFound("Not found");
      if (match.kind === "method-not-allowed") return methodNotAllowed();

      return await match.route.handle({
        request,
        params: match.params,
        store: await options.storeFor(userId),
      });
    } catch (error) {
      options.onError?.(error);
      // Never leak internals (SQL, stack traces) to the client.
      return json(errorBody("Something went wrong"), 500);
    }
  };
}
