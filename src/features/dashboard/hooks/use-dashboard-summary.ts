import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { transactionKeys } from "@/features/transactions/queries/transaction-keys";
import { dashboardService } from "../services/dashboard.service";

export const TREND_MONTHS = 6;

/** The previous month stays on screen while the next one loads. */
export function useDashboardSummary(month: string, months = TREND_MONTHS) {
  return useQuery({
    queryKey: transactionKeys.summary(month, months),
    queryFn: ({ signal }) => dashboardService.summary({ month, months }, { signal }),
    placeholderData: keepPreviousData,
  });
}
