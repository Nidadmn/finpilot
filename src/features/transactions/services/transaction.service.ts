import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import { transactionPageSchema } from "../schemas/transaction-page.schema";
import type { TransactionPage } from "../schemas/transaction-page.schema";
import type { TransactionQuery } from "../schemas/transaction-query.schema";
import {
  transactionSchema,
  type CreateTransactionInput,
  type Transaction,
} from "../schemas/transaction.schema";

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
  };
}

export const transactionService = createTransactionService(apiClient);
