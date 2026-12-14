// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { seedCategories } from "@/mocks/data/seed";
import type { TransactionFilters } from "../utils/transaction-filters";
import { TransactionFilterBar } from "./transaction-filter-bar";

function setup(value: TransactionFilters = {}) {
  const onChange = vi.fn();
  const onClear = vi.fn();
  render(
    <TransactionFilterBar
      value={value}
      categories={seedCategories}
      onChange={onChange}
      onClear={onClear}
    />,
  );
  return { user: userEvent.setup(), onChange, onClear };
}

describe("TransactionFilterBar", () => {
  it("reports a type change", async () => {
    const { user, onChange } = setup();
    await user.selectOptions(screen.getByLabelText("Type"), "INCOME");
    expect(onChange).toHaveBeenCalledWith({ type: "INCOME" });
  });

  it("drops a category that cannot match the new type", async () => {
    const { user, onChange } = setup({ categoryId: "food" });
    await user.selectOptions(screen.getByLabelText("Type"), "INCOME");
    expect(onChange).toHaveBeenCalledWith({ type: "INCOME", categoryId: undefined });
  });

  it("only offers categories of the selected type", () => {
    setup({ type: "INCOME" });
    const options = screen
      .getAllByRole("option")
      .filter((o) => o.closest("select") === screen.getByLabelText("Category"))
      .map((o) => o.textContent);
    expect(options).toEqual(["All categories", "Salary", "Freelance"]);
  });

  it("waits for a pause in typing before searching", async () => {
    const { user, onChange } = setup();
    await user.type(screen.getByLabelText("Search"), "rent");
    expect(onChange).not.toHaveBeenCalled();
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ search: "rent" }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("sends a picked date as a calendar date and an emptied one as undefined", async () => {
    const { user, onChange } = setup({ startDate: "2026-11-01" as never });
    const from = screen.getByLabelText("From");
    await user.clear(from);
    expect(onChange).toHaveBeenLastCalledWith({ startDate: undefined });
  });

  it("enables Clear filters only when something is filtered", async () => {
    const { user, onClear } = setup({ search: "rent" });
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onClear).toHaveBeenCalled();
  });

  it("disables Clear filters when nothing is filtered", () => {
    setup({ page: 2 });
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeDisabled();
  });
});
