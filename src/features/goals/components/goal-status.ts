import type { StatusTone } from "@/components/ui/status";
import type { GoalWithProgress } from "../schemas/goal.schema";

type Status = GoalWithProgress["progress"]["status"];

/**
 * Tone per state; the words come from the dictionary (goals.status). No
 * badge without a deadline: there is no schedule to be on or off.
 */
export const goalTone: Record<Status, StatusTone | null> = {
  completed: "good",
  "on-track": "good",
  behind: "warning",
  overdue: "critical",
  "no-deadline": null,
};
