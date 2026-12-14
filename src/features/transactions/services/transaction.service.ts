import { apiClient, type ApiClient } from "@/lib/api/api-client";
import { transactionPageSchema } from "../schemas/transaction-page.schema";
import type { TransactionPage } from "../schemas/transaction-page.schema";
import type { TransactionQuery } from "../schemas/transaction-query.schema";

/** Every parameter is optional; the API applies the defaults. */
export type ListTransactionsParams = Partial<TransactionQuery>;

export function createTransactionService(client: ApiClient) {
  return {
    list(params: ListTransactionsParams = {}): Promise<TransactionPage> {
      return client.get("/api/transactions", transactionPageSchema, params);
    },
  };
}

export const transactionService = createTransactionService(apiClient);
