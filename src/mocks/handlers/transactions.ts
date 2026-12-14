import { http, HttpResponse } from "msw/http";
import { transactionQuerySchema } from "@/features/transactions/schemas/transaction-query.schema";
import {
  createTransactionSchema,
  transactionImportSchema,
} from "@/features/transactions/schemas/transaction.schema";
import { queryTransactions } from "@/features/transactions/utils/query-transactions";
import { referenceIssues } from "@/features/transactions/utils/reference-issues";
import { db, newId } from "../db";
import {
  badRequest,
  notFound,
  readJson,
  searchParams,
  unprocessable,
  validateBody,
} from "./http-helpers";

const validate = (request: Request) =>
  validateBody(
    request,
    createTransactionSchema,
    (input) =>
      referenceIssues(input, {
        accounts: db.accounts.all(),
        categories: db.categories.all(),
      }),
    "transaction",
  );

const missing = () => notFound("Transaction not found");

/**
 * Thin shells: validate, delegate to tested functions and the store.
 * No filtering, paging or business rules live here.
 */
export const transactionHandlers = [
  http.get("*/api/transactions", ({ request }) => {
    const query = transactionQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    return HttpResponse.json(queryTransactions(db.transactions.all(), query.data));
  }),

  http.post("*/api/transactions", async ({ request }) => {
    const result = await validate(request);
    if ("error" in result) return result.error;
    const created = db.transactions.insert({ id: newId("txn"), ...result.input });
    return HttpResponse.json(created, { status: 201 });
  }),

  /**
   * Bulk import, all or nothing: every row is checked again here (the client
   * is never trusted), and one bad row stops the whole batch.
   */
  http.post("*/api/transactions/import", async ({ request }) => {
    const parsed = transactionImportSchema.safeParse(await readJson(request));
    if (!parsed.success) return badRequest("Invalid import", parsed.error);
    const context = { accounts: db.accounts.all(), categories: db.categories.all() };
    const issues = parsed.data.transactions.flatMap((input, i) =>
      referenceIssues(input, context).map((issue) => ({
        ...issue,
        path: `transactions.${i}.${issue.path}`,
      })),
    );
    if (issues.length > 0) return unprocessable("Import breaks a rule", issues);
    for (const input of parsed.data.transactions) {
      db.transactions.insert({ id: newId("txn"), ...input });
    }
    return HttpResponse.json(
      { imported: parsed.data.transactions.length },
      { status: 201 },
    );
  }),

  http.put<{ id: string }>("*/api/transactions/:id", async ({ request, params }) => {
    const existing = db.transactions.find(params.id);
    if (!existing) return missing();
    const result = await validate(request);
    if ("error" in result) return result.error;
    // Editing amount or date keeps the link to the recurring payment it came from.
    const { recurringId } = existing;
    return HttpResponse.json(
      db.transactions.replace(params.id, {
        id: params.id,
        ...result.input,
        ...(recurringId && { recurringId }),
      }),
    );
  }),

  http.delete<{ id: string }>("*/api/transactions/:id", ({ params }) => {
    if (!db.transactions.remove(params.id)) return missing();
    return new HttpResponse(null, { status: 204 });
  }),
];
