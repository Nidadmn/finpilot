import type { z } from "zod";
import { enableMocking } from "@/mocks/enable-mocking";

export type ApiErrorKind = "http" | "invalid-response" | "network";

/** Every failure the client can produce, so callers handle one error type. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly kind: ApiErrorKind,
    /** HTTP status, or 0 when no response arrived. */
    readonly status: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type QueryParams = Record<string, string | number | undefined>;

export type RequestOptions = {
  /** Aborts the request, e.g. when TanStack Query no longer needs the result. */
  signal?: AbortSignal;
};

export type ApiClient = {
  get<S extends z.ZodType>(
    path: string,
    schema: S,
    params?: QueryParams,
    requestOptions?: RequestOptions,
  ): Promise<z.output<S>>;
};

function buildUrl(baseUrl: string, path: string, params: QueryParams): URL {
  const url = new URL(path, baseUrl);
  for (const [key, value] of Object.entries(params)) {
    // Missing filters are left out, never sent as the text "undefined".
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export type ApiClientOptions = {
  /** Awaited before every request, e.g. until the mock service worker is ready. */
  beforeRequest?: () => Promise<void>;
};

export function createApiClient(
  baseUrl: string,
  options: ApiClientOptions = {},
): ApiClient {
  return {
    async get(path, schema, params = {}, { signal } = {}) {
      const url = buildUrl(baseUrl, path, params);
      await options.beforeRequest?.();

      let response: Response;
      try {
        response = await fetch(url, { headers: { Accept: "application/json" }, signal });
      } catch (cause) {
        // A cancellation is not a failure: rethrow it untouched so callers can tell.
        if (signal?.aborted) throw cause;
        throw new ApiError(`Network error: GET ${url.pathname}`, "network", 0, cause);
      }

      const body = await readBody(response);
      if (!response.ok) {
        throw new ApiError(
          `GET ${url.pathname} failed with ${response.status}`,
          "http",
          response.status,
          body,
        );
      }

      // The response is untrusted input, exactly like form data.
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        throw new ApiError(
          `GET ${url.pathname} returned an unexpected shape`,
          "invalid-response",
          response.status,
          parsed.error.issues,
        );
      }
      return parsed.data;
    },
  };
}

function defaultBaseUrl(): string {
  if (typeof window !== "undefined") return window.location.origin;
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000";
}

export const apiClient = createApiClient(defaultBaseUrl(), {
  beforeRequest: enableMocking,
});
