import { z } from "zod";
import { parseCalendarDate } from "@/lib/finance/calendar-date";
import { parseMoney } from "@/lib/finance/money";

function succeeds(fn: () => unknown): boolean {
  try {
    fn();
    return true;
  } catch {
    return false;
  }
}

/** "YYYY-MM-DD" string in, branded CalendarDate out. */
export const calendarDateSchema = z
  .string()
  .refine((value) => succeeds(() => parseCalendarDate(value)), {
    message: "Enter a valid date",
  })
  .transform((value) => parseCalendarDate(value));

/** API shape: positive integer minor units (kuruş). */
export const moneyMinorSchema = z
  .number()
  .int("Amount must be a whole number of kuruş")
  .positive("Amount must be greater than zero");

/** Form shape: user text like "250,50" in, positive minor units out. */
export const moneyInputSchema = z
  .string()
  .refine((value) => succeeds(() => parseMoney(value)), {
    message: "Enter an amount like 250.50",
  })
  .transform((value) => parseMoney(value))
  .refine((minor) => minor > 0, { message: "Amount must be greater than zero" });

/** "YYYY-MM", e.g. "2026-11". */
export const monthKeySchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, { message: "Enter a month like 2026-11" });

/** Form date field that may stay empty: "" in, undefined out. */
export const optionalDateInputSchema = z
  .literal("")
  .transform(() => undefined)
  .or(calendarDateSchema);
