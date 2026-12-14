import { beforeAll, describe, expect, it } from "vitest";
import { createApiHandler } from "./api/handler";
import { routes } from "./api/routes";
import { createAuth, type Auth } from "./auth";
import { createLocalDatabase, type Database } from "./db/client";
import { createDatabaseStore } from "./db/store";
import { todayIn } from "./today";

/**
 * End to end on the server: real Better Auth, a real (in-memory) Postgres and
 * the real API routes. Only the browser is missing.
 */
const ORIGIN = "http://localhost:3000";
let db: Database;
let auth: Auth;
let api: (request: Request) => Promise<Response>;

beforeAll(async () => {
  process.env.BETTER_AUTH_SECRET ??= "test-secret-test-secret-test-secret-0123";
  db = await createLocalDatabase();
  auth = createAuth(db, { mailer: undefined });
  api = createApiHandler({
    routes,
    getUserId: async (request) =>
      (await auth.api.getSession({ headers: request.headers }))?.user.id ?? null,
    storeFor: async (userId) =>
      createDatabaseStore(db, { userId, today: () => todayIn("Europe/Istanbul") }),
  });
}, 60_000);

function authRequest(path: string, body: unknown) {
  return auth.handler(
    new Request(`${ORIGIN}/api/auth/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify(body),
    }),
  );
}

/** The session cookie a response sets, ready to send back. */
function sessionCookie(response: Response): string {
  const cookies = response.headers.getSetCookie();
  const session = cookies.find((c) => c.includes("session_token="));
  if (!session) throw new Error(`No session cookie in: ${cookies.join(" | ")}`);
  expect(session.toLowerCase()).toContain("httponly");
  return session.split(";")[0] ?? "";
}

async function signUp(email: string) {
  const response = await authRequest("sign-up/email", {
    name: "Test User",
    email,
    password: "correct horse battery",
  });
  expect(response.status).toBe(200);
  return sessionCookie(response);
}

const call = (cookie: string | null, path: string, init: RequestInit = {}) =>
  api(
    new Request(`${ORIGIN}${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        // A real request always names its host; Better Auth resolves its URL from it.
        host: "localhost:3000",
        ...(cookie ? { cookie } : {}),
      },
    }),
  );

const expense = {
  accountId: "acc_main",
  categoryId: "food",
  title: "Groceries",
  amount: 125050,
  currency: "TRY",
  type: "EXPENSE",
  date: "2026-11-12",
};

describe("accounts", () => {
  it("signs a new user up and in", async () => {
    const cookie = await signUp("ayse@example.com");
    expect((await call(cookie, "/api/transactions")).status).toBe(200);
  });

  it("never stores the password as typed", async () => {
    await signUp("plain@example.com");
    const rows = await db.query.account.findMany();
    for (const row of rows) expect(row.password).not.toContain("correct horse");
  });

  it("rejects a second account with the same email", async () => {
    await signUp("twice@example.com");
    const again = await authRequest("sign-up/email", {
      name: "Again",
      email: "twice@example.com",
      password: "another password",
    });
    expect(again.status).toBeGreaterThanOrEqual(400);
  });

  it("rejects a short password", async () => {
    const response = await authRequest("sign-up/email", {
      name: "Short",
      email: "short@example.com",
      password: "1234567",
    });
    expect(response.status).toBe(400);
  });

  it("signs in with the right password only", async () => {
    await signUp("mehmet@example.com");
    const wrong = await authRequest("sign-in/email", {
      email: "mehmet@example.com",
      password: "wrong password!",
    });
    expect(wrong.status).toBe(401);
    const right = await authRequest("sign-in/email", {
      email: "mehmet@example.com",
      password: "correct horse battery",
    });
    expect(right.status).toBe(200);
    expect((await call(sessionCookie(right), "/api/goals")).status).toBe(200);
  });
});

describe("the API with real sessions", () => {
  it("answers 401 without a session or with a forged one", async () => {
    expect((await call(null, "/api/transactions")).status).toBe(401);
    const forged = "better-auth.session_token=not-a-real-token";
    expect((await call(forged, "/api/transactions")).status).toBe(401);
  });

  it("keeps each user's data to themselves", async () => {
    const zeynep = await signUp("zeynep@example.com");
    const can = await signUp("can@example.com");

    const created = await call(zeynep, "/api/transactions", {
      method: "POST",
      body: JSON.stringify(expense),
    });
    expect(created.status).toBe(201);
    const { id } = (await created.json()) as { id: string };

    const mine = (await (await call(zeynep, "/api/transactions")).json()) as {
      meta: { total: number };
    };
    expect(mine.meta.total).toBe(1);

    const theirs = (await (await call(can, "/api/transactions")).json()) as {
      meta: { total: number };
    };
    expect(theirs.meta.total).toBe(0);

    // Knowing the id is not enough to change or delete it.
    const edit = await call(can, `/api/transactions/${id}`, {
      method: "PUT",
      body: JSON.stringify({ ...expense, amount: 1 }),
    });
    expect(edit.status).toBe(404);
    expect(
      (await call(can, `/api/transactions/${id}`, { method: "DELETE" })).status,
    ).toBe(404);
  });

  it("validates input on the server exactly as in the demo", async () => {
    const cookie = await signUp("validate@example.com");
    const response = await call(cookie, "/api/transactions", {
      method: "POST",
      body: JSON.stringify({ ...expense, amount: -5 }),
    });
    expect(response.status).toBe(400);
  });

  it("records a recurring payment and its transaction together", async () => {
    const cookie = await signUp("rent@example.com");
    const today = todayIn("Europe/Istanbul");
    const rule = await call(cookie, "/api/recurring", {
      method: "POST",
      body: JSON.stringify({
        title: "Rent",
        type: "EXPENSE",
        categoryId: "rent",
        amount: 1_200_000,
        frequency: "MONTHLY",
        interval: 1,
        startDate: today,
      }),
    });
    expect(rule.status).toBe(201);
    const { id } = (await rule.json()) as { id: string };

    const paid = await call(cookie, `/api/recurring/${id}/pay`, { method: "POST" });
    expect(paid.status).toBe(201);
    const list = (await (await call(cookie, "/api/transactions")).json()) as {
      data: { recurringId?: string }[];
    };
    expect(list.data.map((t) => t.recurringId)).toEqual([id]);
  });
});
