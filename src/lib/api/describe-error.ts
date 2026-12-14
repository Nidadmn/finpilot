import { en, type Dictionary } from "@/i18n/dictionaries/en";
import { ApiError } from "./api-client";

/** Turns any thrown value into a sentence a user can act on. */
export function describeError(
  error: unknown,
  text: Dictionary["errors"] = en.errors,
): string {
  if (error instanceof ApiError) {
    switch (error.kind) {
      case "network":
        return text.network;
      case "invalid-response":
        return text.invalidResponse;
      case "http":
        if (error.status === 404) return text.notFound;
        if (error.status < 500) return text.badRequest;
        return text.server;
    }
  }
  return text.unknown;
}
