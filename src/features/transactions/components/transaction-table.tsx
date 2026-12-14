import type { ReactNode } from "react";
import type { Category } from "@/features/categories/schemas/category.schema";
import { formatCalendarDate, formatSignedMoney } from "@/lib/finance/format";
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
  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Transactions</caption>
        <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Date
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Title
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Category
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Amount
            </th>
            {renderActions && (
              <th scope="col" className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {transactions.map((t) => (
            <tr key={t.id} className="bg-white dark:bg-zinc-950">
              <td className="whitespace-nowrap px-4 py-3 text-zinc-500 tabular-nums">
                {formatCalendarDate(t.date)}
              </td>
              <td className="px-4 py-3">
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {t.title}
                </span>
                {t.note && <span className="block text-xs text-zinc-500">{t.note}</span>}
              </td>
              <td className="px-4 py-3 text-zinc-600 dark:text-zinc-400">
                {categoriesById.get(t.categoryId)?.name ?? "Uncategorised"}
              </td>
              <td
                className={`whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums ${
                  t.type === "INCOME"
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-zinc-900 dark:text-zinc-100"
                }`}
              >
                {formatSignedMoney(t.amount, t.type)}
              </td>
              {renderActions && (
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {renderActions(t)}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
