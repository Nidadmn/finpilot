export const budgetKeys = {
  all: ["budgets"] as const,
  lists: () => [...budgetKeys.all, "list"] as const,
  list: (month: string) => [...budgetKeys.lists(), { month }] as const,
};
