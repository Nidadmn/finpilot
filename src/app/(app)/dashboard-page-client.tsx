"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";
import { toCalendarDate, toMonthKey } from "@/lib/finance/calendar-date";
import { monthKeySchema } from "@/schemas/primitives";

/**
 * The month lives in the URL (?month=2026-11). Without it, the current month:
 * read during render, which is why this component sits inside <Suspense>.
 */
export function DashboardPageClient() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const requested = monthKeySchema.safeParse(searchParams.get("month"));
  const month = requested.success
    ? requested.data
    : toMonthKey(toCalendarDate(new Date()));

  return (
    <DashboardView
      month={month}
      onMonthChange={(next) =>
        router.replace(`${pathname}?month=${next}`, { scroll: false })
      }
    />
  );
}
