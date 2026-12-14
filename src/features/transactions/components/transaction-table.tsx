"use client";

import type { ReactNode } from "react";
import type { Category } from "@/features/categories/schemas/category.schema";
import { useI18n } from "@/i18n/i18n-provider";
import type { Transaction } from "../schemas/transaction.schema";

/** Pure presentation: rows in, markup out. No data fetching, no business rules. */
export function TransactionTable({
  transactions,
  categoriesById,
  renderActions,
}: {
  transactions: readonly Transaction[];
  categoriesById: ReadonlyMap<string, Category>;
  /** Optional per-row actions (edit, delete), rendered in a trailing column. */
  renderActions?: (transaction: Transaction) => ReactNode;
}) {
  const { t, f } = useI18n();
  const text = t.transactions;
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface shadow-card">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{text.table}</caption>
        <thead className="border-b border-line bg-surface-2 text-xs font-medium text-ink-3">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              {text.date}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {text.title}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {text.category}
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              {text.amount}
            </th>
            {renderActions && (
              <th scope="col" className="px-4 py-3 text-right font-medium">
                <span className="sr-only">{text.actions}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {transactions.map((row) => (
            <tr key={row.id} className="transition-colors hover:bg-surface-2/60">
              <td className="whitespace-nowrap px-4 py-3 text-ink-3 tabular-nums">
                {f.date(row.date)}
              </td>
              <td className="px-4 py-3">
                <span className="font-medium text-ink">{row.title}</span>
                {row.note && <span className="block text-xs text-ink-3">{row.note}</span>}
              </td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink-2">
                  {categoriesById.get(row.categoryId)?.name ?? t.common.uncategorised}
                </span>
              </td>
              <td
                className={`whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums ${
                  row.type === "INCOME" ? "text-brand-soft-ink" : "text-ink"
                }`}
              >
                {f.signedMoney(row.amount, row.type)}
              </td>
              {renderActions && (
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {renderActions(row)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
