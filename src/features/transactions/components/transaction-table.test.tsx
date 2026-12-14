// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { seedCategories, seedTransactions } from "@/mocks/data/seed";
import { TransactionTable } from "./transaction-table";

const categoriesById = new Map(seedCategories.map((c) => [c.id, c]));

function rows() {
  return screen.getAllByRole("row").slice(1); // skip the header row
}

describe("TransactionTable", () => {
  it("renders one row per transaction with date, title, category and signed amount", () => {
    const salary = seedTransactions.find((t) => t.id === "txn_009")!;
    const groceries = seedTransactions.find((t) => t.id === "txn_014")!;
    render(
      <TransactionTable
        transactions={[salary, groceries]}
        categoriesById={categoriesById}
      />,
    );

    const [first, second] = rows();
    expect(within(first!).getByText("1 Nov 2026")).toBeInTheDocument();
    expect(within(first!).getByText("Monthly Salary")).toBeInTheDocument();
    expect(within(first!).getByText("Salary")).toBeInTheDocument();
    expect(within(first!).getByText("+₺35,000.00")).toBeInTheDocument();
    expect(within(second!).getByText("−₺1,430.25")).toBeInTheDocument();
  });

  it("shows the note under the title and a fallback for an unknown category", () => {
    const base = seedTransactions[0]!;
    render(
      <TransactionTable
        transactions={[{ ...base, note: "Paid early", categoryId: "gone" }]}
        categoriesById={categoriesById}
      />,
    );
    expect(screen.getByText("Paid early")).toBeInTheDocument();
    expect(screen.getByText("Uncategorised")).toBeInTheDocument();
  });

  it("adds an actions column only when actions are given", () => {
    const { rerender } = render(
      <TransactionTable
        transactions={seedTransactions.slice(0, 1)}
        categoriesById={categoriesById}
      />,
    );
    expect(screen.queryByText("Actions")).not.toBeInTheDocument();

    rerender(
      <TransactionTable
        transactions={seedTransactions.slice(0, 1)}
        categoriesById={categoriesById}
        renderActions={(t) => <button>Edit {t.title}</button>}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Edit Monthly Salary" }),
    ).toBeInTheDocument();
  });
});
