// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { useCreateTransaction } from "@/features/transactions/hooks/use-transaction-mutations";
import { parseCalendarDate } from "@/lib/finance/calendar-date";
import { renderWithClient } from "@/test/render";
import { BudgetsView } from "./budgets-view";

const meter = (name: string) =>
  screen.getByRole("meter", { name: `${name} budget used` });
const row = (name: string) => meter(name).closest("li")!;

function render(onMessage = vi.fn()) {
  return {
    onMessage,
    ...renderWithClient(
      <>
        <BudgetsView month="2026-11" onMonthChange={() => {}} onMessage={onMessage} />
        <AddRestaurantBill />
      </>,
    ),
  };
}

function AddRestaurantBill() {
  const create = useCreateTransaction();
  return (
    <Button
      onClick={() =>
        create.mutate({
          accountId: "acc_main",
          categoryId: "restaurants",
          title: "Dinner",
          amount: 60000,
          currency: "TRY",
          type: "EXPENSE",
          date: parseCalendarDate("2026-11-25"),
        })
      }
    >
      Add restaurant bill
    </Button>
  );
}

describe("BudgetsView", () => {
  it("shows every budget with a state in words, not only color", async () => {
    render();
    await screen.findByRole("list", { name: "Budgets" });

    expect(row("Entertainment")).toHaveTextContent("Over budget");
    expect(row("Entertainment")).toHaveTextContent("₺299.00 over");
    expect(row("Rent")).toHaveTextContent("Limit reached");
    expect(row("Groceries")).toHaveTextContent("Near limit");
    expect(row("Groceries")).toHaveTextContent("₺319.75 left");
    expect(row("Restaurants")).toHaveTextContent("On track");

    expect(meter("Groceries")).toHaveAttribute(
      "aria-valuetext",
      "₺2,680.25 of ₺3,000.00, 89%",
    );
    // Over the limit the meter is full, never past its maximum.
    expect(meter("Entertainment")).toHaveAttribute("aria-valuenow", "50000");
  });

  it("updates usage when a transaction is added elsewhere", async () => {
    const { user } = render();
    await screen.findByRole("list", { name: "Budgets" });
    expect(row("Restaurants")).toHaveTextContent("On track");

    await user.click(screen.getByRole("button", { name: "Add restaurant bill" }));

    await waitFor(() => expect(row("Restaurants")).toHaveTextContent("Over budget"));
    expect(row("Restaurants")).toHaveTextContent("₺80.00 over");
  });

  it("edits a limit", async () => {
    const { user, onMessage } = render();
    await screen.findByRole("list", { name: "Budgets" });

    await user.click(screen.getByRole("button", { name: "Edit Entertainment budget" }));
    const dialog = screen.getByRole("dialog", { name: "Edit budget" });
    const limit = within(dialog).getByLabelText("Monthly limit (₺)");
    expect(limit).toHaveValue("500.00");
    await user.clear(limit);
    await user.type(limit, "1000");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(row("Entertainment")).toHaveTextContent("On track"));
    expect(onMessage).toHaveBeenCalledWith("Saved the Entertainment budget.");
  });

  it("only offers expense categories without a budget, and adds one", async () => {
    const { user } = render();
    await screen.findByRole("list", { name: "Budgets" });

    // All five expense categories are budgeted in the seed: free one up first.
    await user.click(screen.getByRole("button", { name: "Delete Transport budget" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Delete budget?" })).getByRole("button", {
        name: "Delete",
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("meter", { name: "Transport budget used" })).toBeNull(),
    );

    await user.click(screen.getByRole("button", { name: "Add budget" }));
    const dialog = screen.getByRole("dialog", { name: "Add budget" });
    const select = within(dialog).getByLabelText("Category");
    expect(
      within(select)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Select a category", "Transport"]);

    await user.selectOptions(select, "transport");
    await user.type(within(dialog).getByLabelText("Monthly limit (₺)"), "abc");
    await user.click(within(dialog).getByRole("button", { name: "Add budget" }));
    expect(
      within(dialog).getByLabelText("Monthly limit (₺)"),
    ).toHaveAccessibleDescription("Enter an amount like 250.50");

    await user.clear(within(dialog).getByLabelText("Monthly limit (₺)"));
    await user.type(within(dialog).getByLabelText("Monthly limit (₺)"), "400");
    await user.click(within(dialog).getByRole("button", { name: "Add budget" }));

    await waitFor(() => expect(row("Transport")).toHaveTextContent("Over budget"));
  });

  it("disables Add budget when every expense category has one", async () => {
    render();
    await screen.findByRole("list", { name: "Budgets" });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Add budget" })).toBeDisabled(),
    );
    expect(screen.getByText("Every expense category has a budget.")).toBeInTheDocument();
  });
});
