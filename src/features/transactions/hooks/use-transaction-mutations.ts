import { useMutation, useQueryClient } from "@tanstack/react-query";
import { transactionKeys } from "../queries/transaction-keys";
import type { TransactionPage } from "../schemas/transaction-page.schema";
import type { CreateTransactionInput } from "../schemas/transaction.schema";
import { transactionService } from "../services/transaction.service";
import { removeFromPage } from "../utils/remove-from-page";

/**
 * After a successful write, every transaction query (lists and the dashboard
 * summary) is refetched. Returning the promise keeps the mutation pending
 * until fresh data has arrived, so a dialog closes onto an up-to-date list.
 */
export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTransactionInput) => transactionService.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CreateTransactionInput }) =>
      transactionService.update(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  });
}

/**
 * Optimistic delete: the row disappears at once. If the server refuses, every
 * list is put back exactly as it was. Either way, refetch afterwards so the
 * screen ends up matching the server.
 */
export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => transactionService.remove(id),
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
    onSettled: () => queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  });
}
