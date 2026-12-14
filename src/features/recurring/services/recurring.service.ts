import { z } from "zod";
import { transactionSchema } from "@/features/transactions/schemas/transaction.schema";
import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import {
  recurringListSchema,
  recurringSchema,
  type Recurring,
  type RecurringInput,
  type RecurringList,
} from "../schemas/recurring.schema";

const paymentSchema = z.object({
  recurring: recurringSchema,
  transaction: transactionSchema,
});
export type RecordedPayment = z.output<typeof paymentSchema>;

const path = (id: string) => `/api/recurring/${encodeURIComponent(id)}`;

export function createRecurringService(client: ApiClient) {
  return {
    list(options?: RequestOptions): Promise<RecurringList> {
      return client.get("/api/recurring", recurringListSchema, {}, options);
    },
    create(input: RecurringInput): Promise<Recurring> {
      return client.post("/api/recurring", input, recurringSchema);
    },
    update(id: string, input: RecurringInput): Promise<Recurring> {
      return client.put(path(id), input, recurringSchema);
    },
    remove(id: string): Promise<void> {
      return client.delete(path(id));
    },
    pay(id: string): Promise<RecordedPayment> {
      return client.post(`${path(id)}/pay`, {}, paymentSchema);
    },
  };
}

export const recurringService = createRecurringService(apiClient);
