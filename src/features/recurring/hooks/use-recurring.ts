import { useMutation, useQuery } from "@tanstack/react-query";
import { recurringKeys } from "../queries/recurring-keys";
import type { RecurringInput } from "../schemas/recurring.schema";
import { recurringService } from "../services/recurring.service";

export function useRecurring() {
  return useQuery({
    queryKey: recurringKeys.list(),
    queryFn: ({ signal }) => recurringService.list({ signal }),
  });
}

const meta = { affects: ["recurring"] } as const;

export function useCreateRecurring() {
  return useMutation({
    mutationFn: (input: RecurringInput) => recurringService.create(input),
    meta,
  });
}

export function useUpdateRecurring() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: RecurringInput }) =>
      recurringService.update(id, input),
    meta,
  });
}

export function useDeleteRecurring() {
  return useMutation({ mutationFn: (id: string) => recurringService.remove(id), meta });
}

/** Recording a payment adds a transaction, so every money view refreshes too. */
export function usePayRecurring() {
  return useMutation({
    mutationFn: (id: string) => recurringService.pay(id),
    meta: { affects: ["recurring", "transactions"] },
  });
}
