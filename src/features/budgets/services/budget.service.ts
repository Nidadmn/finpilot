import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import {
  budgetListSchema,
  budgetSchema,
  type Budget,
  type BudgetList,
  type CreateBudgetInput,
} from "../schemas/budget.schema";

export function createBudgetService(client: ApiClient) {
  return {
    list(month: string, options?: RequestOptions): Promise<BudgetList> {
      return client.get("/api/budgets", budgetListSchema, { month }, options);
    },
    create(input: CreateBudgetInput): Promise<Budget> {
      return client.post("/api/budgets", input, budgetSchema);
    },
    update(id: string, input: CreateBudgetInput): Promise<Budget> {
      return client.put(`/api/budgets/${encodeURIComponent(id)}`, input, budgetSchema);
    },
    remove(id: string): Promise<void> {
      return client.delete(`/api/budgets/${encodeURIComponent(id)}`);
    },
  };
}

export const budgetService = createBudgetService(apiClient);
