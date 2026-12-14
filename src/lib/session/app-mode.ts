/**
 * FinPilot runs in one of two modes:
 * - account: signed in, data on the server in Postgres;
 * - demo: no account, the mock API runs in the browser on sample data.
 *
 * NEXT_PUBLIC_API_MOCKING overrides it for a whole deployment:
 * "enabled" means demo for everyone (no backend at all), "disabled" means no
 * demo. Unset, a visitor chooses the demo on the sign-in page.
 *
 * A production build without a database is demo only as well (see
 * next.config.ts, which sets FINPILOT_DEMO_ONLY).
 */
export type MockingSetting = "always" | "never" | "on-request";

export function mockingSetting(
  // Both referenced directly so Next inlines them into the browser bundle.
  value: string | undefined = process.env.NEXT_PUBLIC_API_MOCKING,
  demoOnlyBuild: boolean = process.env.FINPILOT_DEMO_ONLY === "true",
): MockingSetting {
  if (value === "enabled" || demoOnlyBuild) return "always";
  if (value === "disabled") return "never";
  return "on-request";
}

/** Not httpOnly on purpose: it only picks the mode, it grants nothing. */
export const DEMO_COOKIE = "finpilot-demo";

export function hasDemoCookie(cookieHeader: string | null | undefined): boolean {
  return (cookieHeader ?? "")
    .split(";")
    .some((part) => part.trim() === `${DEMO_COOKIE}=1`);
}

/** Accounts exist unless the whole deployment is a demo. */
export const accountsAvailable = (setting: MockingSetting = mockingSetting()) =>
  setting !== "always";

export function isDemoMode(
  setting: MockingSetting = mockingSetting(),
  cookieHeader: string | undefined = typeof document === "undefined"
    ? undefined
    : document.cookie,
): boolean {
  if (setting === "always") return true;
  if (setting === "never") return false;
  return hasDemoCookie(cookieHeader);
}

function writeDemoCookie(value: string, maxAge: number) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${DEMO_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

/** Switches to the demo. The caller reloads so the mock worker starts. */
export function enterDemo(): void {
  writeDemoCookie("1", 60 * 60 * 24 * 30);
}

export function leaveDemo(): void {
  writeDemoCookie("", 0);
}

/**
 * Whether this build can send email, so "Forgot password?" and the
 * verification banner are offered. Set in next.config.ts.
 */
export function emailAvailable(value = process.env.FINPILOT_EMAIL_ENABLED): boolean {
  return value !== "false";
}
