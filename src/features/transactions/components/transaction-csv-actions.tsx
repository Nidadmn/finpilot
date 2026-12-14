"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  useCategories,
  useCategoriesById,
} from "@/features/categories/hooks/use-categories";
import { downloadText } from "@/lib/browser/download";
import { describeError } from "@/lib/api/describe-error";
import { toCalendarDate } from "@/lib/finance/calendar-date";
import { formatCalendarDate, formatSignedMoney } from "@/lib/finance/format";
import { useImportTransactions } from "../hooks/use-transaction-mutations";
import { transactionService } from "../services/transaction.service";
import { DEFAULT_ACCOUNT_ID } from "../utils/form-mapping";
import {
  readTransactionsCsv,
  transactionsToCsv,
  type CsvImport,
} from "../utils/transaction-csv";
import type { TransactionFilters } from "../utils/transaction-filters";

const PREVIEW_ROWS = 5;

/** Export what the filters show; import a file after a preview and a problem report. */
export function TransactionCsvActions({
  filters,
  onMessage,
}: {
  filters: TransactionFilters;
  onMessage: (message: string) => void;
}) {
  const categories = useCategories();
  const categoriesById = useCategoriesById();
  const categoryName = (id: string) => categoriesById.get(id)?.name ?? id;
  const [exporting, setExporting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // Both buttons wait for categories: the file carries names, never ids.
  async function exportCsv() {
    setExporting(true);
    try {
      // Every page of the current filters, not just the one on screen.
      const { type, categoryId, startDate, endDate, search } = filters;
      const all = await transactionService.listAll({
        type,
        categoryId,
        startDate,
        endDate,
        search,
      });
      // "Today" is read when the user acts, never during render.
      const stamp = toCalendarDate(new Date());
      downloadText(
        `finpilot-transactions-${stamp}.csv`,
        transactionsToCsv(all, categoryName),
        "text/csv;charset=utf-8",
      );
      onMessage(`Exported ${all.length} transaction${all.length === 1 ? "" : "s"}.`);
    } catch (error) {
      onMessage(`Couldn't export: ${describeError(error)}`);
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <Button
        onClick={() => void exportCsv()}
        disabled={exporting || !categories.isSuccess}
      >
        {exporting ? "Exporting…" : "Export CSV"}
      </Button>
      <Button onClick={() => setImportOpen(true)} disabled={!categories.isSuccess}>
        Import CSV
      </Button>
      <Modal
        open={importOpen}
        title="Import transactions"
        onClose={() => setImportOpen(false)}
      >
        {importOpen && categories.data && (
          <ImportForm
            read={(text) =>
              readTransactionsCsv(text, {
                categories: categories.data,
                accountId: DEFAULT_ACCOUNT_ID,
              })
            }
            categoryName={categoryName}
            onDone={(count) => {
              setImportOpen(false);
              onMessage(`Imported ${count} transaction${count === 1 ? "" : "s"}.`);
            }}
            onCancel={() => setImportOpen(false)}
          />
        )}
      </Modal>
    </>
  );
}

function ImportForm({
  read,
  categoryName,
  onDone,
  onCancel,
}: {
  read: (text: string) => CsvImport;
  categoryName: (id: string) => string;
  onDone: (count: number) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const [result, setResult] = useState<CsvImport | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const importMany = useImportTransactions();

  async function choose(file: File | undefined) {
    setFailure(null);
    setResult(file ? read(await file.text()) : null);
  }

  async function submit() {
    if (!result?.ok || result.valid.length === 0) return;
    try {
      const { imported } = await importMany.mutateAsync(result.valid.map((r) => r.input));
      onDone(imported);
    } catch (error) {
      setFailure(describeError(error));
    }
  }

  const valid = result?.ok ? result.valid : [];
  const errors = result?.ok ? result.errors : [];
  const badLines = new Set(errors.map((e) => e.line)).size;

  return (
    <div className="space-y-4 text-sm">
      <p className="text-zinc-600 dark:text-zinc-400">
        Columns: Date, Type, Category, Title, Amount, Note. An exported file has the right
        shape.
      </p>
      <div>
        <label htmlFor={`${id}-file`} className="mb-1 block font-medium">
          CSV file
        </label>
        <input
          id={`${id}-file`}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => void choose(e.target.files?.[0])}
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-zinc-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium dark:file:border-zinc-700 dark:file:bg-zinc-900"
        />
      </div>

      {result && !result.ok && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-800">
          {result.error}
        </p>
      )}

      {result?.ok && (
        <div className="space-y-3">
          <p role="status" className="font-medium">
            {valid.length} ready to import
            {badLines > 0 &&
              `, ${badLines} row${badLines === 1 ? "" : "s"} with problems`}
            .
          </p>

          {errors.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-lg border border-red-200 dark:border-red-900">
              <table className="w-full text-left text-xs">
                <caption className="sr-only">Problems found in the file</caption>
                <thead className="bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-200">
                  <tr>
                    <th scope="col" className="px-2 py-1 font-medium">
                      Line
                    </th>
                    <th scope="col" className="px-2 py-1 font-medium">
                      Column
                    </th>
                    <th scope="col" className="px-2 py-1 font-medium">
                      Problem
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {errors.map((e, i) => (
                    <tr key={i} className="border-t border-red-100 dark:border-red-900">
                      <td className="px-2 py-1 tabular-nums">{e.line}</td>
                      <td className="px-2 py-1">{e.column ?? "—"}</td>
                      <td className="px-2 py-1">{e.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {valid.length > 0 && (
            <table className="w-full text-left text-xs tabular-nums">
              <caption className="mb-1 text-left text-zinc-500">
                First {Math.min(valid.length, PREVIEW_ROWS)} of {valid.length}
              </caption>
              <tbody>
                {valid.slice(0, PREVIEW_ROWS).map(({ line, input }) => (
                  <tr
                    key={line}
                    className="border-t border-zinc-100 dark:border-zinc-800"
                  >
                    <td className="py-1 pr-2 whitespace-nowrap">
                      {formatCalendarDate(input.date)}
                    </td>
                    <th scope="row" className="py-1 pr-2 font-normal">
                      {input.title}
                      <span className="block text-zinc-500">
                        {categoryName(input.categoryId)}
                      </span>
                    </th>
                    <td className="py-1 text-right whitespace-nowrap">
                      {formatSignedMoney(input.amount, input.type)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {failure && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-800">
          {failure}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={valid.length === 0 || importMany.isPending}
          onClick={() => void submit()}
        >
          {importMany.isPending
            ? "Importing…"
            : badLines > 0
              ? `Import ${valid.length}, skip ${badLines}`
              : `Import ${valid.length}`}
        </Button>
      </div>
    </div>
  );
}
