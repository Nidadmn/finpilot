import { http, HttpResponse } from "msw/http";
import { describe, expect, it } from "vitest";
import { ApiError, createApiClient } from "@/lib/api/api-client";
import { validationIssues } from "@/lib/api/api-error-body";
import { monthRange } from "@/lib/finance/calendar-date";
import { server } from "@/mocks/server";
import { createTransactionService } from "./transaction.service";

// Runs against the real MSW handler and seed data: client, handler and
// queryTransactions are exercised together, only the network is simulated.
const service = createTransactionService(createApiClient("http://finpilot.test"));

const ids = (page: { data: { id: string }[] }) => page.data.map((t) => t.id);

async function apiError(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.then(
    () => {
      throw new Error("Expected the request to fail");
    },
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

describe("transactionService.list", () => {
  it("returns the first page, newest first, with the full total", async () => {
    const page = await service.list();
    expect(page.meta).toEqual({ page: 1, pageSize: 10, total: 15 });
    expect(page.data).toHaveLength(10);
    expect(page.data[0]?.id).toBe("txn_015");
    expect(page.data[9]?.id).toBe("txn_006");
  });

  it("returns the remaining rows on the next page", async () => {
    const page = await service.list({ page: 2 });
    expect(ids(page)).toEqual(["txn_005", "txn_004", "txn_003", "txn_002", "txn_001"]);
    expect(page.meta.total).toBe(15);
  });

  it("filters by type", async () => {
    const page = await service.list({ type: "INCOME" });
    expect(ids(page)).toEqual(["txn_009", "txn_008", "txn_001"]);
  });

  it("keeps a month-end transaction inside its own month", async () => {
    const { start, end } = monthRange("2026-10");
    const october = await service.list({ startDate: start, endDate: end });
    expect(october.meta.total).toBe(8);
    expect(ids(october)).toContain("txn_008"); // 2026-10-31
    expect(ids(october)).not.toContain("txn_009"); // 2026-11-01
  });

  it("searches titles", async () => {
    const page = await service.list({ search: "grocery" });
    expect(ids(page)).toEqual(["txn_014", "txn_011", "txn_007", "txn_003"]);
  });

  it("returns integer kuruş amounts", async () => {
    const page = await service.list({ pageSize: 100 });
    for (const t of page.data) expect(Number.isSafeInteger(t.amount)).toBe(true);
  });

  it("does not send missing filters as the text 'undefined'", async () => {
    let seen = "";
    server.use(
      http.get("*/api/transactions", ({ request }) => {
        seen = new URL(request.url).search;
        return HttpResponse.json({ data: [], meta: { page: 1, pageSize: 10, total: 0 } });
      }),
    );
    await service.list({ type: undefined, search: "rent" });
    expect(seen).toBe("?search=rent");
  });
});

describe("transactionService.list errors", () => {
  it("reports an invalid query as an http error with the server's reasons", async () => {
    const error = await apiError(service.list({ pageSize: 500 }));
    expect(error.kind).toBe("http");
    expect(error.status).toBe(400);
    expect(error.body).toMatchObject({ error: "Invalid query" });
  });

  it("rejects a response that does not match the schema", async () => {
    server.use(
      http.get("*/api/transactions", () =>
        HttpResponse.json({ data: [{ id: "x", amount: 12.5 }], meta: {} }),
      ),
    );
    const error = await apiError(service.list());
    expect(error.kind).toBe("invalid-response");
    expect(error.status).toBe(200);
  });

  it("keeps a non-JSON error body as text", async () => {
    server.use(
      http.get(
        "*/api/transactions",
        () => new HttpResponse("Internal Server Error", { status: 500 }),
      ),
    );
    const error = await apiError(service.list());
    expect(error).toMatchObject({
      kind: "http",
      status: 500,
      body: "Internal Server Error",
    });
  });

  it("reports a network failure", async () => {
    server.use(http.get("*/api/transactions", () => HttpResponse.error()));
    const error = await apiError(service.list());
    expect(error).toMatchObject({ kind: "network", status: 0 });
  });
});

describe("transactionService.create", () => {
  const input = {
    accountId: "acc_main",
    categoryId: "food",
    title: "Coffee",
    amount: 4250,
    currency: "TRY" as const,
    type: "EXPENSE" as const,
    date: monthRange("2026-11").end,
  };

  it("stores the transaction with a new id and lists it first", async () => {
    const created = await service.create(input);
    expect(created).toMatchObject({ ...input, date: "2026-11-30" });
    expect(created.id).toMatch(/^txn_/);

    const page = await service.list();
    expect(page.meta.total).toBe(16);
    expect(page.data[0]?.id).toBe(created.id);
  });

  it("rejects an invalid body with 400 and field issues", async () => {
    const error = await apiError(service.create({ ...input, amount: -1 }));
    expect(error.status).toBe(400);
    expect(validationIssues(error).map((i) => i.path)).toEqual(["amount"]);
  });

  it("rejects a category of the wrong type with 422", async () => {
    const error = await apiError(service.create({ ...input, type: "INCOME" }));
    expect(error.status).toBe(422);
    expect(validationIssues(error)).toEqual([
      { path: "categoryId", message: "Pick an income category" },
    ]);
  });

  it("starts every test from the seed data again", async () => {
    expect((await service.list()).meta.total).toBe(15);
  });
});

describe("transactionService.update / remove", () => {
  it("replaces a transaction", async () => {
    const { id, ...rest } = (await service.list()).data[0]!;
    const saved = await service.update(id, { ...rest, title: "Concert (VIP)" });
    expect(saved).toMatchObject({ id, title: "Concert (VIP)" });
    expect((await service.list()).data[0]?.title).toBe("Concert (VIP)");
  });

  it("returns 404 when updating a transaction that does not exist", async () => {
    const { id, ...rest } = (await service.list()).data[0]!;
    expect(id).not.toBe("txn_missing");
    const error = await apiError(service.update("txn_missing", rest));
    expect(error.status).toBe(404);
  });

  it("deletes a transaction", async () => {
    await service.remove("txn_015");
    const page = await service.list();
    expect(page.meta.total).toBe(14);
    expect(ids(page)).not.toContain("txn_015");
  });

  it("returns 404 when deleting twice", async () => {
    await service.remove("txn_015");
    expect((await apiError(service.remove("txn_015"))).status).toBe(404);
  });
});

describe("transactionService.importMany", () => {
  const row = {
    accountId: "acc_main",
    categoryId: "food",
    title: "Market",
    amount: 4550,
    currency: "TRY" as const,
    type: "EXPENSE" as const,
    date: monthRange("2026-11").start,
  };

  it("stores every row and reports how many", async () => {
    const result = await service.importMany([row, { ...row, title: "Bakery" }]);
    expect(result).toEqual({ imported: 2 });
    const page = await service.list({ search: "bakery" });
    expect(page.data.map((t) => t.title)).toEqual(["Bakery"]);
    expect((await service.list()).meta.total).toBe(17);
  });

  it("stores nothing when one row breaks a rule, and names that row", async () => {
    const error = await apiError(
      service.importMany([row, { ...row, categoryId: "salary" }]),
    );
    expect(error.status).toBe(422);
    expect(validationIssues(error).map((i) => i.path)).toEqual([
      "transactions.1.categoryId",
    ]);
    expect((await service.list()).meta.total).toBe(15);
  });

  it("rejects an empty import with 400", async () => {
    expect((await apiError(service.importMany([]))).status).toBe(400);
  });
});

describe("transactionService.listAll", () => {
  it("collects every page, newest first", async () => {
    const extra = Array.from({ length: 120 }, (_, i) => ({
      accountId: "acc_main",
      categoryId: "food",
      title: `Bulk ${i}`,
      amount: 100,
      currency: "TRY" as const,
      type: "EXPENSE" as const,
      date: monthRange("2026-09").start,
    }));
    await service.importMany(extra);
    const all = await service.listAll();
    expect(all).toHaveLength(135);
    expect(new Set(all.map((t) => t.id)).size).toBe(135);
    expect(all[0]?.id).toBe("txn_015");
  });

  it("applies the filters", async () => {
    const all = await service.listAll({ type: "INCOME" });
    expect(all.map((t) => t.id)).toEqual(["txn_009", "txn_008", "txn_001"]);
  });
});
