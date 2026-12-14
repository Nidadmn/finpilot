export const insightKeys = {
  all: ["insights"] as const,
  list: (month: string) => [...insightKeys.all, "list", { month }] as const,
};
