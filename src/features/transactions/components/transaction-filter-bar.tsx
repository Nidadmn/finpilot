"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field-styles";
import { useI18n } from "@/i18n/i18n-provider";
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

const fieldClass = inputClass;
const labelClass = "mb-1.5 block text-xs font-medium text-ink-3";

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
  const { t } = useI18n();
  const text = t.transactions;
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
      className="grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] lg:items-end"
    >
      <div>
        <label htmlFor={`${id}-search`} className={labelClass}>
          {text.search}
        </label>
        <input
          id={`${id}-search`}
          type="search"
          placeholder={text.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={fieldClass}
        />
      </div>
      <div>
        <label htmlFor={`${id}-type`} className={labelClass}>
          {text.type}
        </label>
        <select
          id={`${id}-type`}
          value={value.type ?? ""}
          onChange={(e) => changeType(e.target.value)}
          className={fieldClass}
        >
          <option value="">{text.allTypes}</option>
          <option value="INCOME">{t.common.income}</option>
          <option value="EXPENSE">{t.common.expense}</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-category`} className={labelClass}>
          {text.category}
        </label>
        <select
          id={`${id}-category`}
          value={value.categoryId ?? ""}
          onChange={(e) => onChange({ categoryId: e.target.value || undefined })}
          className={fieldClass}
        >
          <option value="">{t.common.allCategories}</option>
          {visibleCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-from`} className={labelClass}>
          {text.from}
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
          {text.to}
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
        {text.clearFilters}
      </Button>
    </div>
  );
}
