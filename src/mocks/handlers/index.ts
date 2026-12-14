import { http } from "msw/http";
import { routes } from "@/server/api/routes";
import { demoStore } from "../demo-store";

const methods = { GET: http.get, POST: http.post, PUT: http.put, DELETE: http.delete };

/**
 * The demo serves the very same routes as the server, backed by the
 * browser's storage instead of Postgres.
 */
export const handlers = routes.map((route) =>
  methods[route.method](`*${route.path}`, ({ request, params }) =>
    route.handle({
      request,
      params: Object.fromEntries(
        Object.entries(params).map(([key, value]) => [key, String(value)]),
      ),
      store: demoStore,
    }),
  ),
);
