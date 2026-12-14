import { apiClient, type ApiClient, type RequestOptions } from "@/lib/api/api-client";
import {
  goalListSchema,
  goalSchema,
  type ContributionInput,
  type Goal,
  type GoalInput,
  type GoalList,
} from "../schemas/goal.schema";

const path = (id: string) => `/api/goals/${encodeURIComponent(id)}`;

export function createGoalService(client: ApiClient) {
  return {
    list(options?: RequestOptions): Promise<GoalList> {
      return client.get("/api/goals", goalListSchema, {}, options);
    },
    create(input: GoalInput): Promise<Goal> {
      return client.post("/api/goals", input, goalSchema);
    },
    update(id: string, input: GoalInput): Promise<Goal> {
      return client.put(path(id), input, goalSchema);
    },
    remove(id: string): Promise<void> {
      return client.delete(path(id));
    },
    contribute(id: string, input: ContributionInput): Promise<Goal> {
      return client.post(`${path(id)}/contributions`, input, goalSchema);
    },
  };
}

export const goalService = createGoalService(apiClient);
