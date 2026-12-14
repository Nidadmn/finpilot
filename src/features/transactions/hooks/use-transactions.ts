import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { transactionKeys } from "../queries/transaction-keys";
import {
  transactionService,
  type ListTransactionsParams,
} from "../services/transaction.service";

/**
 * Server state for the transaction list. While the next page or filter loads,
 * the previous result stays on screen (isPlaceholderData is true), and the
 * outdated request is cancelled.
 */
export function useTransactions(params: ListTransactionsParams = {}) {
  return useQuery({
    queryKey: transactionKeys.list(params),
    queryFn: ({ signal }) => transactionService.list(params, { signal }),
    placeholderData: keepPreviousData,
  });
}
