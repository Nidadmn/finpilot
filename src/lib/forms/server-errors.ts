import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { validationIssues } from "@/lib/api/api-error-body";
import { en, type Dictionary } from "@/i18n/dictionaries/en";
import { describeError } from "@/lib/api/describe-error";

/**
 * Puts a failed submit back on the form: rule violations the server reported
 * (400/422) under their own field, anything else as one message for the form.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  fields: readonly FieldPath<T>[],
  setError: UseFormSetError<T>,
  text: Dictionary["errors"] = en.errors,
): void {
  const known = new Set<string>(fields);
  const issues = validationIssues(error).filter((issue) => known.has(issue.path));
  if (issues.length === 0) {
    setError("root", { message: describeError(error, text) });
    return;
  }
  for (const issue of issues) {
    setError(issue.path as FieldPath<T>, { message: issue.message });
  }
}
