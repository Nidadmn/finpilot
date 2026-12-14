import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import {
  forecastSchema,
  type ForecastData,
  type ForecastHorizon,
} from "../schemas/forecast.schema";

export function createForecastService(client: ApiClient) {
  return {
    get(days: ForecastHorizon, options?: RequestOptions): Promise<ForecastData> {
      return client.get("/api/forecast", forecastSchema, { days }, options);
    },
  };
}

export const forecastService = createForecastService(apiClient);
