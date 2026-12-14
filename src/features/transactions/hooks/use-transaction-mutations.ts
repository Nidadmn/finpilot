import { useMutation, useQueryClient } from "@tanstack/react-query";
import { transactionKeys } from "../queries/transaction-keys";
import type { CreateTransactionInput } from "../schemas/transaction.schema";
import { transactionService } from "../services/transaction.service";

/**
 * After a successful create, every transaction query (lists, and later the
 * dashboard summary) is refetched. Returning the promise keeps the mutation
 * pending until fresh data has arrived, so the dialog closes onto an
 * up-to-date list.
 */
export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTransactionInput) => transactionService.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: transactionKeys.all }),
  });
}
