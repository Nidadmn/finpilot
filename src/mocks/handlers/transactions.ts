import { http, HttpResponse } from "msw/http";
import type { z } from "zod";
import { transactionQuerySchema } from "@/features/transactions/schemas/transaction-query.schema";
import { createTransactionSchema } from "@/features/transactions/schemas/transaction.schema";
import { queryTransactions } from "@/features/transactions/utils/query-transactions";
import { referenceIssues } from "@/features/transactions/utils/reference-issues";
import { errorBody } from "@/lib/api/api-error-body";
import { db, newId } from "../db";

function toIssues(error: z.ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/**
 * Validates a create/replace body: shape first (400), then rules that need
 * the other records (422). Returns the parsed input or an error response.
 */
async function validateBody(request: Request) {
  const parsed = createTransactionSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return {
      error: HttpResponse.json(errorBody("Invalid transaction", toIssues(parsed.error)), {
        status: 400,
      }),
    };
  }
  const issues = referenceIssues(parsed.data, {
    accounts: db.accounts.all(),
    categories: db.categories.all(),
  });
  if (issues.length > 0) {
    return {
      error: HttpResponse.json(errorBody("Transaction breaks a rule", issues), {
        status: 422,
      }),
    };
  }
  return { input: parsed.data };
}

const notFound = () =>
  HttpResponse.json(errorBody("Transaction not found"), { status: 404 });

/**
 * Thin shells: validate, delegate to tested functions and the store.
 * No filtering, paging or business rules live here.
 */
export const transactionHandlers = [
  http.get("*/api/transactions", ({ request }) => {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = transactionQuerySchema.safeParse(params);
    if (!query.success) {
      return HttpResponse.json(errorBody("Invalid query", toIssues(query.error)), {
        status: 400,
      });
    }
    return HttpResponse.json(queryTransactions(db.transactions.all(), query.data));
  }),

  http.post("*/api/transactions", async ({ request }) => {
    const result = await validateBody(request);
    if ("error" in result) return result.error;
    const created = db.transactions.insert({ id: newId("txn"), ...result.input });
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put<{ id: string }>("*/api/transactions/:id", async ({ request, params }) => {
    if (!db.transactions.find(params.id)) return notFound();
    const result = await validateBody(request);
    if ("error" in result) return result.error;
    return HttpResponse.json(
      db.transactions.replace(params.id, { id: params.id, ...result.input }),
    );
  }),

  http.delete<{ id: string }>("*/api/transactions/:id", ({ params }) => {
    if (!db.transactions.remove(params.id)) return notFound();
    return new HttpResponse(null, { status: 204 });
  }),
];
