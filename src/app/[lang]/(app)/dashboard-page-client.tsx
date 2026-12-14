"use client";

import { DashboardView } from "@/features/dashboard/components/dashboard-view";
import { useMonthParam } from "@/lib/navigation/use-month-param";

export function DashboardPageClient() {
  const [month, setMonth] = useMonthParam();
  return <DashboardView month={month} onMonthChange={setMonth} />;
}
