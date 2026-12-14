import { describe, expect, it } from "vitest";
import { authErrorKind } from "./auth-error";

describe("authErrorKind", () => {
  it.each([
    [{ status: 401, code: "INVALID_EMAIL_OR_PASSWORD" }, "invalid-credentials"],
    [{ status: 422, code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" }, "email-taken"],
    [{ status: 400, code: "PASSWORD_TOO_SHORT" }, "password-too-short"],
    [{ status: 429 }, "too-many-attempts"],
    [{ status: 500, code: "INTERNAL" }, "failed"],
    [{}, "failed"],
  ] as const)("%j -> %s", (error, kind) => {
    expect(authErrorKind(error)).toBe(kind);
  });
});
