import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { budgetKeys } from "../queries/budget-keys";
import type { CreateBudgetInput } from "../schemas/budget.schema";
import { budgetService } from "../services/budget.service";

/**
 * Usage is computed from transactions, so this query declares that
 * dependency: adding an expense anywhere refreshes the budget bars.
 */
export function useBudgets(month: string) {
  return useQuery({
    queryKey: budgetKeys.list(month),
    queryFn: ({ signal }) => budgetService.list(month, { signal }),
    placeholderData: keepPreviousData,
    meta: { dependsOn: ["transactions"] },
  });
}

const meta = { affects: ["budgets"] } as const;

export function useCreateBudget() {
  return useMutation({
    mutationFn: (input: CreateBudgetInput) => budgetService.create(input),
    meta,
  });
}

export function useUpdateBudget() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CreateBudgetInput }) =>
      budgetService.update(id, input),
    meta,
  });
}

export function useDeleteBudget() {
  return useMutation({
    mutationFn: (id: string) => budgetService.remove(id),
    meta,
  });
}
