import {
  contributionInputSchema,
  goalInputSchema,
} from "@/features/goals/schemas/goal.schema";
import { buildGoalList } from "@/features/goals/utils/build-goal-list";
import { contributionIssues, goalIssues } from "@/features/goals/utils/goal-rules";
import { json, noContent, notFound, validateBody } from "../responses";
import { route } from "../route";

const missing = () => notFound("Goal not found");

export const goalRoutes = [
  route("GET", "/api/goals", async ({ store }) =>
    json(buildGoalList(await store.goals.all(), store.today())),
  ),

  route("POST", "/api/goals", async ({ request, store }) => {
    const today = store.today();
    const result = await validateBody(
      request,
      goalInputSchema,
      (input) => goalIssues(input, today),
      "goal",
    );
    if ("error" in result) return result.error;
    const created = await store.goals.insert({
      id: store.newId("goal"),
      ...result.input,
      createdOn: today,
      contributions: [],
    });
    return json(created, 201);
  }),

  route("PUT", "/api/goals/:id", async ({ request, params, store }) => {
    const goal = await store.goals.find(params.id ?? "");
    if (!goal) return missing();
    const result = await validateBody(
      request,
      goalInputSchema,
      (input) => goalIssues(input, goal.createdOn),
      "goal",
    );
    if ("error" in result) return result.error;
    // Name, target and deadline change; the start date and history never do.
    return json(
      await store.goals.replace(goal.id, {
        ...goal,
        ...result.input,
        targetDate: result.input.targetDate,
      }),
    );
  }),

  route("DELETE", "/api/goals/:id", async ({ params, store }) => {
    if (!(await store.goals.remove(params.id ?? ""))) return missing();
    return noContent();
  }),

  route("POST", "/api/goals/:id/contributions", async ({ request, params, store }) => {
    const goal = await store.goals.find(params.id ?? "");
    if (!goal) return missing();
    const result = await validateBody(
      request,
      contributionInputSchema,
      (input) =>
        contributionIssues(input, { createdOn: goal.createdOn, today: store.today() }),
      "contribution",
    );
    if ("error" in result) return result.error;
    const updated = await store.goals.replace(goal.id, {
      ...goal,
      contributions: [...goal.contributions, { id: store.newId("con"), ...result.input }],
    });
    return json(updated, 201);
  }),
];
