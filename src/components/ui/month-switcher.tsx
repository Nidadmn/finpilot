import { addMonthsToKey } from "@/lib/finance/calendar-date";
import { formatMonthKey } from "@/lib/finance/format";
import { Button } from "./button";

/** Month heading with Previous/Next. The heading is announced when it changes. */
export function MonthSwitcher({
  month,
  onMonthChange,
}: {
  month: string;
  onMonthChange: (month: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="text-lg font-semibold" aria-live="polite">
        {formatMonthKey(month)}
      </h2>
      <div className="flex gap-2">
        <Button onClick={() => onMonthChange(addMonthsToKey(month, -1))}>
          Previous month
        </Button>
        <Button onClick={() => onMonthChange(addMonthsToKey(month, 1))}>
          Next month
        </Button>
      </div>
    </div>
  );
}
