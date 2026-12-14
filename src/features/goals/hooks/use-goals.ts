import { useMutation, useQuery } from "@tanstack/react-query";
import { goalKeys } from "../queries/goal-keys";
import type { ContributionInput, GoalInput } from "../schemas/goal.schema";
import { goalService } from "../services/goal.service";

export function useGoals() {
  return useQuery({
    queryKey: goalKeys.list(),
    queryFn: ({ signal }) => goalService.list({ signal }),
  });
}

const meta = { affects: ["goals"] } as const;

export function useCreateGoal() {
  return useMutation({
    mutationFn: (input: GoalInput) => goalService.create(input),
    meta,
  });
}

export function useUpdateGoal() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: GoalInput }) =>
      goalService.update(id, input),
    meta,
  });
}

export function useDeleteGoal() {
  return useMutation({ mutationFn: (id: string) => goalService.remove(id), meta });
}

export function useContribute() {
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ContributionInput }) =>
      goalService.contribute(id, input),
    meta,
  });
}
