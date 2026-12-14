// @vitest-environment jsdom
import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithClient } from "@/test/render";
import { AddTransactionDialog } from "./add-transaction-dialog";
import { TransactionsView } from "./transactions-view";

function Page({ onCreated }: { onCreated?: () => void }) {
  return (
    <>
      <AddTransactionDialog onCreated={onCreated} />
      <TransactionsView
        filters={{}}
        onFiltersChange={() => {}}
        onClearFilters={() => {}}
      />
    </>
  );
}

describe("AddTransactionDialog", () => {
  it("adds a transaction that then appears in the list", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 14, 9, 30) });
    const onCreated = vi.fn();
    const { user } = renderWithClient(<Page onCreated={onCreated} />);
    await screen.findByText("Concert Ticket");

    await user.click(screen.getByRole("button", { name: "Add transaction" }));
    const dialog = screen.getByRole("dialog", { name: "Add transaction" });
    expect(within(dialog).getByLabelText("Date")).toHaveValue("2026-12-14");

    await user.type(within(dialog).getByLabelText("Title"), "Team lunch");
    await user.type(within(dialog).getByLabelText("Amount (₺)"), "320");
    await user.selectOptions(within(dialog).getByLabelText("Category"), "restaurants");
    await user.click(within(dialog).getByRole("button", { name: "Add transaction" }));

    expect(await screen.findByText("Team lunch")).toBeInTheDocument();
    expect(screen.getByText("\u2212₺320.00")).toBeInTheDocument();
    expect(onCreated).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Team lunch" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it("closes without saving on Cancel", async () => {
    const { user } = renderWithClient(<Page />);
    await user.click(screen.getByRole("button", { name: "Add transaction" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
