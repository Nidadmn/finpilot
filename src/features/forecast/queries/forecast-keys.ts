import type { ForecastHorizon } from "../schemas/forecast.schema";

export const forecastKeys = {
  all: ["forecast"] as const,
  get: (days: ForecastHorizon) => [...forecastKeys.all, { days }] as const,
};
