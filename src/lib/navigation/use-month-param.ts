"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toCalendarDate, toMonthKey } from "@/lib/finance/calendar-date";
import { monthKeySchema } from "@/schemas/primitives";

/**
 * The month a screen shows lives in the URL (?month=2026-11), so it can be
 * shared and survives a reload. Without it, the current month: read during
 * render, which is why callers sit inside <Suspense>.
 */
export function useMonthParam(): [string, (month: string) => void] {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const requested = monthKeySchema.safeParse(searchParams.get("month"));
  const month = requested.success
    ? requested.data
    : toMonthKey(toCalendarDate(new Date()));

  const setMonth = (next: string) =>
    router.replace(`${pathname}?month=${next}`, { scroll: false });

  return [month, setMonth];
}
