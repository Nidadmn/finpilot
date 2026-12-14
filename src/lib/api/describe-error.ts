import { ApiError } from "./api-client";

/** Turns any thrown value into a sentence a user can act on. */
export function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.kind) {
      case "network":
        return "Couldn't reach the server. Check your connection and try again.";
      case "invalid-response":
        return "The server sent data we couldn't read. Please try again later.";
      case "http":
        if (error.status === 404) return "We couldn't find what you were looking for.";
        if (error.status < 500)
          return "The request was not valid. Please check your input.";
        return "The server had a problem. Please try again.";
    }
  }
  return "Something went wrong. Please try again.";
}
