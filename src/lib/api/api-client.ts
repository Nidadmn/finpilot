import type { z } from "zod";
import { handleSessionExpired } from "@/lib/session/sign-out";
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

type Method = "GET" | "POST" | "PUT" | "DELETE";

export type ApiClient = {
  get<S extends z.ZodType>(
    path: string,
    schema: S,
    params?: QueryParams,
    requestOptions?: RequestOptions,
  ): Promise<z.output<S>>;
  post<S extends z.ZodType>(path: string, body: unknown, schema: S): Promise<z.output<S>>;
  put<S extends z.ZodType>(path: string, body: unknown, schema: S): Promise<z.output<S>>;
  /** Resolves with nothing: a successful delete has no body to validate. */
  delete(path: string): Promise<void>;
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
  if (text === "") return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export type ApiClientOptions = {
  /** Awaited before every request, e.g. until the mock service worker is ready. */
  beforeRequest?: () => Promise<void>;
  /** Called on a 401, before the error is thrown: the session is missing or expired. */
  onUnauthorized?: () => void;
};

export function createApiClient(
  baseUrl: string,
  options: ApiClientOptions = {},
): ApiClient {
  type Sent = { label: string; status: number; body: unknown };

  /** Sends the request; throws ApiError for network failures and non-2xx responses. */
  async function send(
    method: Method,
    path: string,
    init: { params?: QueryParams; body?: unknown; signal?: AbortSignal } = {},
  ): Promise<Sent> {
    const url = buildUrl(baseUrl, path, init.params ?? {});
    const label = `${method} ${url.pathname}`;
    await options.beforeRequest?.();

    const headers: Record<string, string> = { Accept: "application/json" };
    if (init.body !== undefined) headers["Content-Type"] = "application/json";

    let response: Response;
    try {
      response = await fetch(url, {
        method,
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: init.signal,
      });
    } catch (cause) {
      // A cancellation is not a failure: rethrow it untouched so callers can tell.
      if (init.signal?.aborted) throw cause;
      throw new ApiError(`Network error: ${label}`, "network", 0, cause);
    }

    const body = await readBody(response);
    if (response.status === 401) options.onUnauthorized?.();
    if (!response.ok) {
      throw new ApiError(
        `${label} failed with ${response.status}`,
        "http",
        response.status,
        body,
      );
    }
    return { label, status: response.status, body };
  }

  /** The response is untrusted input, exactly like form data. */
  function parse<S extends z.ZodType>(
    { label, status, body }: Sent,
    schema: S,
  ): z.output<S> {
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        `${label} returned an unexpected shape`,
        "invalid-response",
        status,
        parsed.error.issues,
      );
    }
    return parsed.data;
  }

  return {
    get: async (path, schema, params, { signal } = {}) =>
      parse(await send("GET", path, { params, signal }), schema),
    post: async (path, body, schema) => parse(await send("POST", path, { body }), schema),
    put: async (path, body, schema) => parse(await send("PUT", path, { body }), schema),
    delete: async (path) => {
      await send("DELETE", path);
    },
  };
}

function defaultBaseUrl(): string {
  if (typeof window !== "undefined") return window.location.origin;
  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000";
}

export const apiClient = createApiClient(defaultBaseUrl(), {
  beforeRequest: enableMocking,
  onUnauthorized: () => void handleSessionExpired(),
});
