import type { Frequency } from "../schemas/recurring.schema";

const unit: Record<Frequency, [string, string]> = {
  WEEKLY: ["Weekly", "weeks"],
  MONTHLY: ["Monthly", "months"],
  YEARLY: ["Yearly", "years"],
};

/** "Monthly", "Every 2 weeks". */
export function describeSchedule(frequency: Frequency, interval: number): string {
  const [single, plural] = unit[frequency];
  return interval === 1 ? single : `Every ${interval} ${plural}`;
}
