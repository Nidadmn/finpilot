// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { downloadText } from "@/lib/browser/download";
import { renderWithClient } from "@/test/render";
import { TransactionCsvActions } from "./transaction-csv-actions";
import { TransactionsView } from "./transactions-view";

// jsdom cannot download files; the CSV text is what matters here.
vi.mock("@/lib/browser/download", () => ({ downloadText: vi.fn() }));

function Page({
  filters = {},
  onMessage = () => {},
}: {
  filters?: Parameters<typeof TransactionCsvActions>[0]["filters"];
  onMessage?: (message: string) => void;
}) {
  return (
    <>
      <TransactionCsvActions filters={filters} onMessage={onMessage} />
      <TransactionsView
        filters={{}}
        onFiltersChange={() => {}}
        onClearFilters={() => {}}
      />
    </>
  );
}

function csvFile(lines: string[]) {
  return new File([lines.join("\r\n")], "import.csv", { type: "text/csv" });
}

describe("TransactionCsvActions export", () => {
  it("waits for categories, so the file never carries category ids", async () => {
    renderWithClient(<Page />);
    const button = screen.getByRole("button", { name: "Export CSV" });
    expect(button).toBeDisabled();
    await vi.waitFor(() => expect(button).toBeEnabled());
  });

  it("downloads every transaction matching the filters, not just one page", async () => {
    const onMessage = vi.fn();
    const { user } = renderWithClient(
      <Page filters={{ type: "EXPENSE", page: 2 }} onMessage={onMessage} />,
    );
    await user.click(screen.getByRole("button", { name: "Export CSV" }));

    await vi.waitFor(() => expect(onMessage).toHaveBeenCalled());
    expect(onMessage).toHaveBeenCalledWith("Exported 12 transactions.");
    const [filename, text, type] = vi.mocked(downloadText).mock.calls.at(-1)!;
    expect(filename).toMatch(/^finpilot-transactions-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(type).toBe("text/csv;charset=utf-8");
    const lines = text.replace(/^﻿/, "").trimEnd().split("\r\n");
    expect(lines[0]).toBe("Date,Type,Category,Title,Amount,Note");
    expect(lines).toHaveLength(13);
    expect(lines[1]).toBe("2026-11-13,EXPENSE,Entertainment,Concert Ticket,799.00,");
  });
});

describe("TransactionCsvActions import", () => {
  async function openImport() {
    const onMessage = vi.fn();
    const utils = renderWithClient(<Page onMessage={onMessage} />);
    await screen.findByText("Concert Ticket");
    await utils.user.click(screen.getByRole("button", { name: "Import CSV" }));
    const dialog = screen.getByRole("dialog", { name: "Import transactions" });
    return { ...utils, dialog, onMessage };
  }

  it("previews the good rows, lists the bad ones by line, and imports the rest", async () => {
    const { user, dialog, onMessage } = await openImport();
    await user.upload(
      within(dialog).getByLabelText("CSV file"),
      csvFile([
        "Date,Type,Category,Title,Amount,Note",
        "2026-11-20,EXPENSE,Groceries,Farmers market,320.50,",
        "2026-11-31,EXPENSE,Groceries,Bad date,10,",
        "2026-11-21,INCOME,Groceries,Wrong category,10,",
        "2026-11-22,EXPENSE,Restaurants,'=Lunch,85,",
      ]),
    );

    expect(await within(dialog).findByRole("status")).toHaveTextContent(
      "2 ready to import, 2 rows with problems.",
    );
    const problems = within(dialog).getByRole("table", {
      name: "Problems found in the file",
    });
    expect(within(problems).getByText("Use a date like 2026-11-12")).toBeInTheDocument();
    expect(
      within(problems).getByText("Groceries is an expense category"),
    ).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Import 2, skip 2" }));

    await vi.waitFor(() =>
      expect(onMessage).toHaveBeenCalledWith("Imported 2 transactions."),
    );
    expect(await screen.findByText("Farmers market")).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    // The formula guard added on export is removed again on import.
    expect(screen.getByText("=Lunch")).toBeInTheDocument();
  });

  it("explains a file it cannot read and offers nothing to import", async () => {
    const { user, dialog } = await openImport();
    await user.upload(
      within(dialog).getByLabelText("CSV file"),
      csvFile(["When,What", "2026-11-20,Lunch"]),
    );
    expect(await within(dialog).findByRole("alert")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Import 0" })).toBeDisabled();
  });
});
