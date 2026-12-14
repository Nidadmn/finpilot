"use client";

import { useFlash } from "@/components/ui/flash";
import { BudgetsView } from "@/features/budgets/components/budgets-view";
import { useMonthParam } from "@/lib/navigation/use-month-param";

export function BudgetsPageClient() {
  const [month, setMonth] = useMonthParam();
  const { flash, node } = useFlash(6000);
  return (
    <div className="space-y-2">
      {node}
      <BudgetsView month={month} onMonthChange={setMonth} onMessage={flash} />
    </div>
  );
}
