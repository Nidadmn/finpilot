import { z } from "zod";
import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import { transactionPageSchema } from "../schemas/transaction-page.schema";
import type { TransactionPage } from "../schemas/transaction-page.schema";
import type { TransactionQuery } from "../schemas/transaction-query.schema";
import {
  transactionSchema,
  type CreateTransactionInput,
  type Transaction,
} from "../schemas/transaction.schema";

const importResultSchema = z.object({ imported: z.number().int() });

/** Every parameter is optional; the API applies the defaults. */
export type ListTransactionsParams = Partial<TransactionQuery>;

export function createTransactionService(client: ApiClient) {
  return {
    list(
      params: ListTransactionsParams = {},
      options?: RequestOptions,
    ): Promise<TransactionPage> {
      return client.get("/api/transactions", transactionPageSchema, params, options);
    },
    create(input: CreateTransactionInput): Promise<Transaction> {
      return client.post("/api/transactions", input, transactionSchema);
    },
    update(id: string, input: CreateTransactionInput): Promise<Transaction> {
      return client.put(
        `/api/transactions/${encodeURIComponent(id)}`,
        input,
        transactionSchema,
      );
    },
    remove(id: string): Promise<void> {
      return client.delete(`/api/transactions/${encodeURIComponent(id)}`);
    },
    importMany(transactions: CreateTransactionInput[]): Promise<{ imported: number }> {
      return client.post(
        "/api/transactions/import",
        { transactions },
        importResultSchema,
      );
    },
    /** Every transaction matching the filters, page by page, newest first. */
    async listAll(params: Omit<ListTransactionsParams, "page" | "pageSize"> = {}) {
      const all: Transaction[] = [];
      for (let page = 1; ; page += 1) {
        const result = await client.get("/api/transactions", transactionPageSchema, {
          ...params,
          page,
          pageSize: 100,
        });
        all.push(...result.data);
        if (all.length >= result.meta.total || result.data.length === 0) return all;
      }
    },
  };
}

export const transactionService = createTransactionService(apiClient);
