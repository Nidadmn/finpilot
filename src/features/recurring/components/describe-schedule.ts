import type { Dictionary } from "@/i18n/dictionaries/en";
import type { Frequency } from "../schemas/recurring.schema";

/** "Monthly", "Every 2 weeks" (or the Turkish equivalent). */
export function describeSchedule(
  frequency: Frequency,
  interval: number,
  text: Dictionary["recurring"]["schedule"],
): string {
  return interval === 1 ? text[frequency] : text.every(interval, frequency);
}
