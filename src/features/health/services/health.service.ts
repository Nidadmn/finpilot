import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import { healthReportSchema, type HealthReport } from "../schemas/health.schema";

export function createHealthService(client: ApiClient) {
  return {
    get(options?: RequestOptions): Promise<HealthReport> {
      return client.get("/api/health", healthReportSchema, {}, options);
    },
  };
}

export const healthService = createHealthService(apiClient);
