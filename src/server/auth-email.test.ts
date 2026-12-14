import { beforeAll, describe, expect, it } from "vitest";
import { createAuth, type Auth } from "./auth";
import { createLocalDatabase } from "./db/client";
import type { Email, Mailer } from "./email/mailer";

/** Password reset and email verification end to end, with the mailbox captured. */
const ORIGIN = "http://localhost:3000";
const sent: Email[] = [];
const mailer: Mailer = { send: async (email) => void sent.push(email) };
let auth: Auth;

beforeAll(async () => {
  process.env.BETTER_AUTH_SECRET ??= "test-secret-test-secret-test-secret-0123";
  auth = createAuth(await createLocalDatabase(), { mailer });
}, 60_000);

const request = (path: string, init: { body?: unknown; cookie?: string } = {}) =>
  auth.handler(
    new Request(path.startsWith("http") ? path : `${ORIGIN}/api/auth/${path}`, {
      method: init.body === undefined ? "GET" : "POST",
      headers: {
        "content-type": "application/json",
        origin: ORIGIN,
        host: "localhost:3000",
        ...(init.cookie ? { cookie: init.cookie } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    }),
  );

const cookieOf = (response: Response) =>
  (response.headers.getSetCookie().find((c) => c.includes("session_token=")) ?? "").split(
    ";",
  )[0] ?? "";

/** The link in the last email to this address. */
function lastLink(to: string): string {
  const email = sent.filter((e) => e.to === to).at(-1);
  const link = email?.text.match(/https?:\/\/\S+/)?.[0];
  if (!link) throw new Error(`No link emailed to ${to}`);
  return link;
}

async function signUp(email: string, locale = "tr") {
  const response = await request("sign-up/email", {
    body: {
      name: "Ada",
      email,
      password: "old password 123",
      callbackURL: `/${locale}?email-verified=1`,
    },
  });
  expect(response.status).toBe(200);
  return cookieOf(response);
}

const session = async (cookie: string) =>
  (await (await request("get-session", { cookie })).json()) as {
    user: { emailVerified: boolean };
  } | null;

describe("email verification", () => {
  it("emails a link on sign-up, in the page's language, and the link verifies the address", async () => {
    const cookie = await signUp("verify@example.com", "en");
    const email = sent.find((e) => e.to === "verify@example.com");
    expect(email?.subject).toBe("Verify your FinPilot email address");
    expect((await session(cookie))?.user.emailVerified).toBe(false);

    const response = await request(lastLink("verify@example.com"));
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/en?email-verified=1");
    expect((await session(cookie))?.user.emailVerified).toBe(true);
  });

  it("does not lock an unverified account out", async () => {
    await signUp("unverified@example.com");
    const response = await request("sign-in/email", {
      body: { email: "unverified@example.com", password: "old password 123" },
    });
    expect(response.status).toBe(200);
  });

  it("reports a tampered link back to the page instead of verifying", async () => {
    const response = await request(
      `${ORIGIN}/api/auth/verify-email?token=not-a-token&callbackURL=%2Ftr%3Femail-verified%3D1`,
    );
    expect(response.headers.get("location")).toMatch(/^\/tr\?email-verified=1&error=/);
  });
});

describe("password reset", () => {
  it("resets the password through the emailed link and signs out every session", async () => {
    const oldCookie = await signUp("reset@example.com");
    const asked = await request("request-password-reset", {
      body: { email: "reset@example.com", redirectTo: "/tr/reset-password" },
    });
    expect(asked.status).toBe(200);
    const email = sent.filter((e) => e.to === "reset@example.com").at(-1);
    expect(email?.subject).toBe("FinPilot şifrenizi sıfırlayın");

    // The emailed link checks the token and hands it to our page.
    const landing = await request(lastLink("reset@example.com"));
    const location = new URL(landing.headers.get("location") ?? "", ORIGIN);
    expect(location.pathname).toBe("/tr/reset-password");
    const token = location.searchParams.get("token");
    expect(token).toBeTruthy();

    const reset = await request("reset-password", {
      body: { token, newPassword: "new password 456" },
    });
    expect(reset.status).toBe(200);

    const signIn = (password: string) =>
      request("sign-in/email", { body: { email: "reset@example.com", password } });
    expect((await signIn("old password 123")).status).toBe(401);
    expect((await signIn("new password 456")).status).toBe(200);
    expect(await session(oldCookie)).toBeNull();
  });

  it("a reset link works only once", async () => {
    await signUp("once@example.com");
    await request("request-password-reset", {
      body: { email: "once@example.com", redirectTo: "/tr/reset-password" },
    });
    const landing = await request(lastLink("once@example.com"));
    const token = new URL(landing.headers.get("location") ?? "", ORIGIN).searchParams.get(
      "token",
    );
    const use = () =>
      request("reset-password", { body: { token, newPassword: "another pass 789" } });
    expect((await use()).status).toBe(200);
    expect((await use()).status).toBe(400);
  });

  it("answers the same for an unknown address, and sends nothing", async () => {
    const before = sent.length;
    const response = await request("request-password-reset", {
      body: { email: "nobody@example.com", redirectTo: "/tr/reset-password" },
    });
    expect(response.status).toBe(200);
    expect(sent.length).toBe(before);
  });
});
