import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import { insightListSchema, type InsightList } from "../schemas/insight.schema";

export function createInsightService(client: ApiClient) {
  return {
    list(month: string, options?: RequestOptions): Promise<InsightList> {
      return client.get("/api/insights", insightListSchema, { month }, options);
    },
  };
}

export const insightService = createInsightService(apiClient);
