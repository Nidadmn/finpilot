import { useMutation, useQueryClient } from "@tanstack/react-query";
import { transactionKeys } from "../queries/transaction-keys";
import type { TransactionPage } from "../schemas/transaction-page.schema";
import type { CreateTransactionInput } from "../schemas/transaction.schema";
import { transactionService } from "../services/transaction.service";
import { removeFromPage } from "../utils/remove-from-page";

/**
 * Every write declares that it changes transactions. The query client then
 * refetches every query that depends on them (lists, the dashboard summary,
 * budget usage, forecasts) before the mutation resolves, so a dialog closes
 * onto up-to-date screens.
 */
const meta = { affects: ["transactions"] } as const;

export function useCreateTransaction() {
  return useMutation({
    mutationFn: (input: CreateTransactionInput) => transactionService.create(input),
    meta,
  });
}

export function useImportTransactions() {
  return useMutation({
    mutationFn: (inputs: CreateTransactionInput[]) =>
      transactionService.importMany(inputs),
    meta,
  });
}

export function useUpdateTransaction() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CreateTransactionInput }) =>
      transactionService.update(id, input),
    meta,
  });
}

/**
 * Optimistic delete: the row disappears at once. If the server refuses, every
 * list is put back exactly as it was; the refetch afterwards (from meta) makes
 * the screen match the server either way.
 */
export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transactionService.remove(id),
    meta,
    onMutate: async (id) => {
      // Stop in-flight list fetches from overwriting the optimistic state.
      await queryClient.cancelQueries({ queryKey: transactionKeys.lists() });
      const snapshot = queryClient.getQueriesData<TransactionPage>({
        queryKey: transactionKeys.lists(),
      });
      queryClient.setQueriesData<TransactionPage>(
        { queryKey: transactionKeys.lists() },
        (page) => page && removeFromPage(page, id),
      );
      return { snapshot };
    },
    onError: (_error, _id, onMutateResult) => {
      for (const [key, data] of onMutateResult?.snapshot ?? []) {
        queryClient.setQueryData(key, data);
      }
    },
  });
}
