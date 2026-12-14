export type AuthErrorKind =
  | "invalid-credentials"
  | "email-taken"
  | "password-too-short"
  | "too-many-attempts"
  | "failed";

/** Better Auth's error, reduced to what the form can explain to the user. */
export function authErrorKind(error: {
  status?: number;
  code?: string | undefined;
}): AuthErrorKind {
  const code = error.code ?? "";
  if (error.status === 429) return "too-many-attempts";
  if (code.startsWith("USER_ALREADY_EXISTS")) return "email-taken";
  if (code === "PASSWORD_TOO_SHORT") return "password-too-short";
  if (code === "INVALID_EMAIL_OR_PASSWORD" || error.status === 401) {
    return "invalid-credentials";
  }
  return "failed";
}
