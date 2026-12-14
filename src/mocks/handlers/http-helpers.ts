import { HttpResponse } from "msw/http";
import type { z } from "zod";
import { errorBody, type ApiIssue } from "@/lib/api/api-error-body";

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
  HttpResponse.json(errorBody(message, toIssues(error)), { status: 400 });

export const unprocessable = (message: string, issues: ApiIssue[]) =>
  HttpResponse.json(errorBody(message, issues), { status: 422 });

export const notFound = (message: string) =>
  HttpResponse.json(errorBody(message), { status: 404 });

export const searchParams = (request: Request) =>
  Object.fromEntries(new URL(request.url).searchParams);

/**
 * Validates a create/replace body: shape first (400), then rules that need
 * the other records (422). Returns the parsed input or an error response.
 */
export async function validateBody<S extends z.ZodType>(
  request: Request,
  schema: S,
  rules: (input: z.output<S>) => ApiIssue[],
  /** Lower case, e.g. "budget": used in the error message. */
  label: string,
): Promise<{ input: z.output<S> } | { error: Response }> {
  const parsed = schema.safeParse(await readJson(request));
  if (!parsed.success) return { error: badRequest(`Invalid ${label}`, parsed.error) };
  const issues = rules(parsed.data);
  if (issues.length > 0) {
    const name = label.charAt(0).toUpperCase() + label.slice(1);
    return { error: unprocessable(`${name} breaks a rule`, issues) };
  }
  return { input: parsed.data };
}
