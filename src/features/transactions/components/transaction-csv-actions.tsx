"use client";

import { Download, Upload } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { formAlertClass, inputClass, labelClass } from "@/components/ui/field-styles";
import { Modal } from "@/components/ui/modal";
import {
  useCategories,
  useCategoriesById,
} from "@/features/categories/hooks/use-categories";
import { en } from "@/i18n/dictionaries/en";
import { tr } from "@/i18n/dictionaries/tr";
import { useI18n } from "@/i18n/i18n-provider";
import { downloadText } from "@/lib/browser/download";
import { describeError } from "@/lib/api/describe-error";
import { toCalendarDate } from "@/lib/finance/calendar-date";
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
  const { t } = useI18n();
  const text = t.transactions.csv;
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
        `${text.fileName}-${stamp}.csv`,
        transactionsToCsv(all, categoryName),
        "text/csv;charset=utf-8",
      );
      onMessage(text.exported(all.length));
    } catch (error) {
      onMessage(text.exportFailed(describeError(error, t.errors)));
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
        <Download aria-hidden />
        {exporting ? text.exporting : text.export}
      </Button>
      <Button onClick={() => setImportOpen(true)} disabled={!categories.isSuccess}>
        <Upload aria-hidden />
        {text.import}
      </Button>
      <Modal
        open={importOpen}
        title={text.importTitle}
        onClose={() => setImportOpen(false)}
      >
        {importOpen && categories.data && (
          <ImportForm
            read={(text) =>
              readTransactionsCsv(text, {
                categories: categories.data,
                accountId: DEFAULT_ACCOUNT_ID,
                // A file from either language imports in both.
                aliases: (c) => [en.categories[c.id], tr.categories[c.id]],
              })
            }
            categoryName={categoryName}
            onDone={(count) => {
              setImportOpen(false);
              onMessage(text.imported(count));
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
  const { t, f, tm } = useI18n();
  const text = t.transactions.csv;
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
      setFailure(describeError(error, t.errors));
    }
  }

  const valid = result?.ok ? result.valid : [];
  const errors = result?.ok ? result.errors : [];
  const badLines = new Set(errors.map((e) => e.line)).size;

  return (
    <div className="space-y-4 text-sm">
      <p className="text-ink-2">{text.columns}</p>
      <div>
        <label htmlFor={`${id}-file`} className={labelClass}>
          {text.file}
        </label>
        <input
          id={`${id}-file`}
          type="file"
          accept=".csv,text/csv"
          onChange={(e) => void choose(e.target.files?.[0])}
          className={`${inputClass} h-auto py-1.5 file:mr-3 file:rounded-md file:border-0 file:bg-surface-3 file:px-3 file:py-1 file:text-sm file:font-medium file:text-ink`}
        />
      </div>

      {result && !result.ok && (
        <p role="alert" className={formAlertClass}>
          {tm(result.error)}
        </p>
      )}

      {result?.ok && (
        <div className="space-y-3">
          <p role="status" className="font-medium">
            {text.ready(valid.length, badLines)}
          </p>

          {errors.length > 0 && (
            <div className="max-h-48 overflow-y-auto rounded-lg border border-danger/30">
              <table className="w-full text-left text-xs">
                <caption className="sr-only">{text.problems}</caption>
                <thead className="bg-danger-soft text-danger-ink">
                  <tr>
                    <th scope="col" className="px-2 py-1 font-medium">
                      {text.line}
                    </th>
                    <th scope="col" className="px-2 py-1 font-medium">
                      {text.column}
                    </th>
                    <th scope="col" className="px-2 py-1 font-medium">
                      {text.problem}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {errors.map((e, i) => (
                    <tr key={i} className="border-t border-danger/20">
                      <td className="px-2 py-1 tabular-nums">{e.line}</td>
                      <td className="px-2 py-1">{e.column ?? "—"}</td>
                      <td className="px-2 py-1">{tm(e.message)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {valid.length > 0 && (
            <table className="w-full text-left text-xs tabular-nums">
              <caption className="mb-1 text-left text-ink-3">
                {text.preview(Math.min(valid.length, PREVIEW_ROWS), valid.length)}
              </caption>
              <tbody>
                {valid.slice(0, PREVIEW_ROWS).map(({ line, input }) => (
                  <tr key={line} className="border-t border-line">
                    <td className="py-1 pr-2 whitespace-nowrap">{f.date(input.date)}</td>
                    <th scope="row" className="py-1 pr-2 font-normal">
                      {input.title}
                      <span className="block text-ink-3">
                        {categoryName(input.categoryId)}
                      </span>
                    </th>
                    <td className="py-1 text-right whitespace-nowrap">
                      {f.signedMoney(input.amount, input.type)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {failure && (
        <p role="alert" className={formAlertClass}>
          {failure}
        </p>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button
          variant="primary"
          disabled={valid.length === 0 || importMany.isPending}
          onClick={() => void submit()}
        >
          {importMany.isPending
            ? text.importing
            : text.importButton(valid.length, badLines)}
        </Button>
      </div>
    </div>
  );
}
