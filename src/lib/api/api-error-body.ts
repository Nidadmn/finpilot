import { z } from "zod";
import { ApiError } from "./api-client";

/** The error body every handler returns, so the UI can show field-level messages. */
export const apiIssueSchema = z.object({ path: z.string(), message: z.string() });
export const apiErrorBodySchema = z.object({
  error: z.string(),
  issues: apiIssueSchema.array().default([]),
});

export type ApiIssue = z.output<typeof apiIssueSchema>;

export function errorBody(error: string, issues: ApiIssue[] = []) {
  return { error, issues };
}

/** Field problems the server reported (400/422), or [] for anything else. */
export function validationIssues(error: unknown): ApiIssue[] {
  if (!(error instanceof ApiError) || error.kind !== "http") return [];
  if (error.status !== 400 && error.status !== 422) return [];
  const parsed = apiErrorBodySchema.safeParse(error.body);
  return parsed.success ? parsed.data.issues : [];
}
