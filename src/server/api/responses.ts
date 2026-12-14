import type { z } from "zod";
import { errorBody, type ApiIssue } from "@/lib/api/api-error-body";

/** Plain web Responses, so the same routes run in MSW and in Next. */
export const json = (data: unknown, status = 200) => Response.json(data, { status });

export const noContent = () => new Response(null, { status: 204 });

export function toIssues(error: z.ZodError): ApiIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

export const badRequest = (message: string, error: z.ZodError) =>
  json(errorBody(message, toIssues(error)), 400);

export const unauthorized = () => json(errorBody("Sign in to continue"), 401);

export const notFound = (message: string) => json(errorBody(message), 404);

export const methodNotAllowed = () => json(errorBody("Method not allowed"), 405);

export const unprocessable = (message: string, issues: ApiIssue[]) =>
  json(errorBody(message, issues), 422);

export const searchParams = (request: Request) =>
  Object.fromEntries(new URL(request.url).searchParams);

/**
 * Validates a create/replace body: shape first (400), then rules that need
 * the other records (422). Returns the parsed input or an error response.
 */
export async function validateBody<S extends z.ZodType>(
  request: Request,
  schema: S,
  rules: (input: z.output<S>) => ApiIssue[] | Promise<ApiIssue[]>,
  /** Lower case, e.g. "budget": used in the error message. */
  label: string,
): Promise<{ input: z.output<S> } | { error: Response }> {
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return { error: badRequest(`Invalid ${label}`, parsed.error) };
  const issues = await rules(parsed.data);
  if (issues.length > 0) {
    const name = label.charAt(0).toUpperCase() + label.slice(1);
    return { error: unprocessable(`${name} breaks a rule`, issues) };
  }
  return { input: parsed.data };
}
