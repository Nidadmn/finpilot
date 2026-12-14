/** Query flag the verification link adds to the page it opens. */
export const VERIFIED_PARAM = "email-verified";

/** "/tr" -> "/tr?email-verified=1": where a verification link sends the user back to. */
export function verifyCallback(home: string): string {
  return `${home}?${VERIFIED_PARAM}=1`;
}

export type VerifyOutcome = "verified" | "invalid-link" | null;

/**
 * What the verification link reported. Better Auth appends ?error=… to the
 * callback when a token is expired or already used.
 */
export function verifyOutcome(params: URLSearchParams): VerifyOutcome {
  if (params.get(VERIFIED_PARAM) !== "1") return null;
  return params.get("error") ? "invalid-link" : "verified";
}
