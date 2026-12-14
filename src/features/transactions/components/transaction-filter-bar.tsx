"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Category } from "@/features/categories/schemas/category.schema";
import { parseCalendarDate, type CalendarDate } from "@/lib/finance/calendar-date";
import type { TransactionType } from "../schemas/transaction.schema";
import {
  hasActiveFilters,
  type TransactionFilters,
  type TransactionFiltersPatch,
} from "../utils/transaction-filters";

export const SEARCH_DEBOUNCE_MS = 300;

function toCalendarDate(value: string): CalendarDate | undefined {
  try {
    return value ? parseCalendarDate(value) : undefined;
  } catch {
    return undefined;
  }
}

const fieldClass =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
const labelClass = "mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400";

export function TransactionFilterBar({
  value,
  categories,
  onChange,
  onClear,
}: {
  value: TransactionFilters;
  categories: readonly Category[];
  onChange: (patch: TransactionFiltersPatch) => void;
  onClear: () => void;
}) {
  const id = useId();
  const [search, setSearch] = useState(value.search ?? "");

  // Follow outside changes (clear button, back/forward navigation).
  const [syncedSearch, setSyncedSearch] = useState(value.search);
  if (syncedSearch !== value.search) {
    setSyncedSearch(value.search);
    // Our own debounced update comes back trimmed; keep what the user is typing.
    if (search.trim() !== (value.search ?? "")) setSearch(value.search ?? "");
  }

  // Typing updates the field at once but the URL only after a pause.
  useEffect(() => {
    const next = search.trim() || undefined;
    if (next === value.search) return;
    const timer = setTimeout(() => onChange({ search: next }), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search, value.search, onChange]);

  const visibleCategories = value.type
    ? categories.filter((c) => c.type === value.type)
    : categories;

  function changeType(raw: string) {
    const type = (raw || undefined) as TransactionType | undefined;
    const category = categories.find((c) => c.id === value.categoryId);
    // A category of the other type can never match, so drop it with the type change.
    const keepCategory = !type || !category || category.type === type;
    onChange(keepCategory ? { type } : { type, categoryId: undefined });
  }

  return (
    <div
      role="search"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] lg:items-end"
    >
      <div>
        <label htmlFor={`${id}-search`} className={labelClass}>
          Search
        </label>
        <input
          id={`${id}-search`}
          type="search"
          placeholder="Title or note"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor={`${id}-type`} className={labelClass}>
          Type
        </label>
        <select
          id={`${id}-type`}
          value={value.type ?? ""}
          onChange={(e) => changeType(e.target.value)}
          className={fieldClass}
        >
          <option value="">All types</option>
          <option value="INCOME">Income</option>
          <option value="EXPENSE">Expense</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-category`} className={labelClass}>
          Category
        </label>
        <select
          id={`${id}-category`}
          value={value.categoryId ?? ""}
          onChange={(e) => onChange({ categoryId: e.target.value || undefined })}
          className={fieldClass}
        >
          <option value="">All categories</option>
          {visibleCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-from`} className={labelClass}>
          From
        </label>
        <input
          id={`${id}-from`}
          type="date"
          value={value.startDate ?? ""}
          max={value.endDate}
          onChange={(e) => onChange({ startDate: toCalendarDate(e.target.value) })}
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor={`${id}-to`} className={labelClass}>
          To
        </label>
        <input
          id={`${id}-to`}
          type="date"
          value={value.endDate ?? ""}
          min={value.startDate}
          onChange={(e) => onChange({ endDate: toCalendarDate(e.target.value) })}
          className={fieldClass}
        />
      </div>
      <Button variant="ghost" onClick={onClear} disabled={!hasActiveFilters(value)}>
        Clear filters
      </Button>
    </div>
  );
}
