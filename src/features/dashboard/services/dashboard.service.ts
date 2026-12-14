import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import {
  dashboardSummarySchema,
  type DashboardQuery,
  type DashboardSummary,
} from "../schemas/dashboard-summary.schema";

export function createDashboardService(client: ApiClient) {
  return {
    summary(query: DashboardQuery, options?: RequestOptions): Promise<DashboardSummary> {
      return client.get("/api/dashboard/summary", dashboardSummarySchema, query, options);
    },
  };
}

export const dashboardService = createDashboardService(apiClient);
