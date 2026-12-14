import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { forecastKeys } from "../queries/forecast-keys";
import type { ForecastHorizon } from "../schemas/forecast.schema";
import { forecastService } from "../services/forecast.service";

export function useForecast(days: ForecastHorizon) {
  return useQuery({
    queryKey: forecastKeys.get(days),
    queryFn: ({ signal }) => forecastService.get(days, { signal }),
    placeholderData: keepPreviousData,
    meta: { dependsOn: ["transactions", "recurring"] },
  });
}
