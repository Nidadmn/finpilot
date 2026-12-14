import { transactionQuerySchema } from "@/features/transactions/schemas/transaction-query.schema";
import {
  createTransactionSchema,
  transactionImportSchema,
} from "@/features/transactions/schemas/transaction.schema";
import { queryTransactions } from "@/features/transactions/utils/query-transactions";
import { referenceIssues } from "@/features/transactions/utils/reference-issues";
import {
  badRequest,
  json,
  noContent,
  notFound,
  readJson,
  searchParams,
  unprocessable,
  validateBody,
} from "../responses";
import { route } from "../route";
import type { FinanceStore } from "../store";

const references = async (store: FinanceStore) => ({
  accounts: await store.accounts(),
  categories: await store.categories(),
});

const validate = (request: Request, store: FinanceStore) =>
  validateBody(
    request,
    createTransactionSchema,
    async (input) => referenceIssues(input, await references(store)),
    "transaction",
  );

const missing = () => notFound("Transaction not found");

/**
 * Thin shells: validate, delegate to tested functions and the store.
 * No filtering, paging or business rules live here.
 */
export const transactionRoutes = [
  route("GET", "/api/transactions", async ({ request, store }) => {
    const query = transactionQuerySchema.safeParse(searchParams(request));
    if (!query.success) return badRequest("Invalid query", query.error);
    return json(queryTransactions(await store.transactions.all(), query.data));
  }),

  route("POST", "/api/transactions", async ({ request, store }) => {
    const result = await validate(request, store);
    if ("error" in result) return result.error;
    const created = await store.transactions.insert({
      id: store.newId("txn"),
      ...result.input,
    });
    return json(created, 201);
  }),

  /**
   * Bulk import, all or nothing: every row is checked again here (the client
   * is never trusted), and one bad row stops the whole batch.
   */
  route("POST", "/api/transactions/import", async ({ request, store }) => {
    const parsed = transactionImportSchema.safeParse(await readJson(request));
    if (!parsed.success) return badRequest("Invalid import", parsed.error);
    const context = await references(store);
    const issues = parsed.data.transactions.flatMap((input, i) =>
      referenceIssues(input, context).map((issue) => ({
        ...issue,
        path: `transactions.${i}.${issue.path}`,
      })),
    );
    if (issues.length > 0) return unprocessable("Import breaks a rule", issues);
    await store.atomic(async (tx) => {
      for (const input of parsed.data.transactions) {
        await tx.transactions.insert({ id: tx.newId("txn"), ...input });
      }
    });
    return json({ imported: parsed.data.transactions.length }, 201);
  }),

  route("PUT", "/api/transactions/:id", async ({ request, params, store }) => {
    const existing = await store.transactions.find(params.id ?? "");
    if (!existing) return missing();
    const result = await validate(request, store);
    if ("error" in result) return result.error;
    // Editing amount or date keeps the link to the recurring payment it came from.
    const { recurringId } = existing;
    return json(
      await store.transactions.replace(existing.id, {
        id: existing.id,
        ...result.input,
        ...(recurringId && { recurringId }),
      }),
    );
  }),

  route("DELETE", "/api/transactions/:id", async ({ params, store }) => {
    if (!(await store.transactions.remove(params.id ?? ""))) return missing();
    return noContent();
  }),
];
