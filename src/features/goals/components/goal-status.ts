import type { StatusTone } from "@/components/ui/status";
import type { GoalWithProgress } from "../schemas/goal.schema";

type Status = GoalWithProgress["progress"]["status"];

/** No badge without a deadline: there is no schedule to be on or off. */
export const goalStatus: Record<Status, { tone: StatusTone; label: string } | null> = {
  completed: { tone: "good", label: "Completed" },
  "on-track": { tone: "good", label: "On track" },
  behind: { tone: "warning", label: "Behind schedule" },
  overdue: { tone: "critical", label: "Past due" },
  "no-deadline": null,
};
