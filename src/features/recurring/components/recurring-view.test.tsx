// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { db } from "@/mocks/db";
import { renderWithClient } from "@/test/render";
import { RecurringView } from "./recurring-view";

const row = (title: string) =>
  screen.getByRole("rowheader", { name: new RegExp(`^${title}`) }).closest("tr")!;

async function render() {
  const onMessage = vi.fn();
  const result = renderWithClient(<RecurringView onMessage={onMessage} />);
  await screen.findByRole("table");
  return { onMessage, ...result };
}

describe("RecurringView", () => {
  it("shows when each payment is next due, in words", async () => {
    await render();

    expect(row("Metro card top-up")).toHaveTextContent("Every 2 weeks");
    expect(row("Metro card top-up")).toHaveTextContent("2 Nov 2026 · 12 days overdue");
    expect(row("Metro card top-up")).toHaveTextContent("Overdue");
    expect(row("Website hosting")).toHaveTextContent("20 Nov 2026 · in 6 days");
    expect(row("Website hosting")).toHaveTextContent("Due soon");
    expect(row("Monthly Salary")).toHaveTextContent("+₺35,000.00");
    expect(row("Online course")).toHaveTextContent("Ended");

    expect(screen.getByText(/Still to pay through 14 Dec 2026/)).toBeInTheDocument();
    expect(screen.getByText("₺14,399.99", { exact: false })).toBeInTheDocument();
  });

  it("offers Record payment only when a payment is due", async () => {
    await render();
    expect(
      within(row("Metro card top-up")).getByRole("button", { name: /Record payment/ }),
    ).toBeEnabled();
    expect(
      within(row("Rent")).queryByRole("button", { name: /Record payment/ }),
    ).toBeNull();
  });

  it("records a payment as a transaction and moves to the next date", async () => {
    const { user, onMessage } = await render();

    await user.click(
      screen.getByRole("button", { name: "Record payment for Metro card top-up" }),
    );

    await waitFor(() =>
      expect(row("Metro card top-up")).toHaveTextContent("16 Nov 2026 · in 2 days"),
    );
    expect(onMessage).toHaveBeenCalledWith(
      "Recorded “Metro card top-up” (₺250.00) as a transaction.",
    );
    expect(
      db.transactions.all().filter((t) => t.recurringId === "rec_metro"),
    ).toHaveLength(1);
  });

  it("adds a recurring payment and validates the interval", async () => {
    const { user, onMessage } = await render();

    await user.click(screen.getByRole("button", { name: "Add recurring payment" }));
    const dialog = screen.getByRole("dialog", { name: "Add recurring payment" });
    await user.type(within(dialog).getByLabelText("Title"), "Gym");
    await user.type(within(dialog).getByLabelText("Amount (₺)"), "900");
    await user.selectOptions(within(dialog).getByLabelText("Category"), "entertainment");
    const interval = within(dialog).getByLabelText("Repeats every");
    await user.clear(interval);
    await user.type(interval, "0");
    const start = within(dialog).getByLabelText("First payment");
    await user.clear(start);
    await user.type(start, "2026-12-05");

    await user.click(
      within(dialog).getByRole("button", { name: "Add recurring payment" }),
    );
    expect(interval).toHaveAccessibleDescription("Enter at least 1");

    await user.clear(interval);
    await user.type(interval, "1");
    await user.click(
      within(dialog).getByRole("button", { name: "Add recurring payment" }),
    );

    await waitFor(() => expect(row("Gym")).toHaveTextContent("5 Dec 2026 · in 21 days"));
    expect(onMessage).toHaveBeenCalledWith("Added “Gym”.");
  });

  it("deletes a schedule after confirmation", async () => {
    const { user } = await render();
    await user.click(screen.getByRole("button", { name: "Delete Online course" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Delete recurring payment?" })).getByRole(
        "button",
        { name: "Delete" },
      ),
    );
    await waitFor(() =>
      expect(screen.queryByRole("rowheader", { name: /^Online course/ })).toBeNull(),
    );
  });
});
