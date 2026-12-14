import type { CalendarDate } from "@/lib/finance/calendar-date";
import { calculateGoalProgress } from "@/lib/finance/goal";
import type { Goal, GoalList } from "../schemas/goal.schema";

const FINISHED = new Set(["completed"]);

/**
 * Goals with their progress on `today`. Open goals come first, the nearest
 * deadline first (goals without one after those); completed goals last.
 */
export function buildGoalList(goals: readonly Goal[], today: CalendarDate): GoalList {
  const withProgress = goals.map((goal) => ({
    ...goal,
    progress: calculateGoalProgress({
      target: goal.targetAmount,
      contributions: goal.contributions,
      createdOn: goal.createdOn,
      targetDate: goal.targetDate,
      today,
    }),
  }));
  const rank = (g: (typeof withProgress)[number]) =>
    FINISHED.has(g.progress.status) ? 2 : g.targetDate ? 0 : 1;
  withProgress.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      (a.targetDate ?? "").localeCompare(b.targetDate ?? "") ||
      a.name.localeCompare(b.name),
  );
  return { today, goals: withProgress };
}
