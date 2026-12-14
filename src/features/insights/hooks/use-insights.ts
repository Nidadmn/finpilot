import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { insightKeys } from "../queries/insight-keys";
import { insightService } from "../services/insight.service";

/** Derived from everything else, so any write anywhere refreshes it. */
export function useInsights(month: string) {
  return useQuery({
    queryKey: insightKeys.list(month),
    queryFn: ({ signal }) => insightService.list(month, { signal }),
    placeholderData: keepPreviousData,
    meta: { dependsOn: ["transactions", "budgets", "goals", "recurring"] },
  });
}
