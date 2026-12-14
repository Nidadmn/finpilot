import { http, HttpResponse } from "msw/http";
import {
  contributionInputSchema,
  goalInputSchema,
} from "@/features/goals/schemas/goal.schema";
import { buildGoalList } from "@/features/goals/utils/build-goal-list";
import { contributionIssues, goalIssues } from "@/features/goals/utils/goal-rules";
import { db, demoToday, newId } from "../db";
import { notFound, validateBody } from "./http-helpers";

const missing = () => notFound("Goal not found");

export const goalHandlers = [
  http.get("*/api/goals", () =>
    HttpResponse.json(buildGoalList(db.goals.all(), demoToday())),
  ),

  http.post("*/api/goals", async ({ request }) => {
    const today = demoToday();
    const result = await validateBody(
      request,
      goalInputSchema,
      (input) => goalIssues(input, today),
      "goal",
    );
    if ("error" in result) return result.error;
    const created = db.goals.insert({
      id: newId("goal"),
      ...result.input,
      createdOn: today,
      contributions: [],
    });
    return HttpResponse.json(created, { status: 201 });
  }),

  http.put<{ id: string }>("*/api/goals/:id", async ({ request, params }) => {
    const goal = db.goals.find(params.id);
    if (!goal) return missing();
    const result = await validateBody(
      request,
      goalInputSchema,
      (input) => goalIssues(input, goal.createdOn),
      "goal",
    );
    if ("error" in result) return result.error;
    // Name, target and deadline change; the start date and history never do.
    return HttpResponse.json(
      db.goals.replace(goal.id, {
        ...goal,
        ...result.input,
        targetDate: result.input.targetDate,
      }),
    );
  }),

  http.delete<{ id: string }>("*/api/goals/:id", ({ params }) => {
    if (!db.goals.remove(params.id)) return missing();
    return new HttpResponse(null, { status: 204 });
  }),

  http.post<{ id: string }>(
    "*/api/goals/:id/contributions",
    async ({ request, params }) => {
      const goal = db.goals.find(params.id);
      if (!goal) return missing();
      const result = await validateBody(
        request,
        contributionInputSchema,
        (input) =>
          contributionIssues(input, { createdOn: goal.createdOn, today: demoToday() }),
        "contribution",
      );
      if ("error" in result) return result.error;
      const updated = db.goals.replace(goal.id, {
        ...goal,
        contributions: [...goal.contributions, { id: newId("con"), ...result.input }],
      });
      return HttpResponse.json(updated, { status: 201 });
    },
  ),
];
