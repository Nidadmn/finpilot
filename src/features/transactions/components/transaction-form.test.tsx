// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/api-client";
import { errorBody } from "@/lib/api/api-error-body";
import { seedCategories } from "@/mocks/data/seed";
import type { TransactionFormInput } from "../schemas/transaction.schema";
import { TransactionForm } from "./transaction-form";

const empty: TransactionFormInput = {
  type: "EXPENSE",
  categoryId: "",
  title: "",
  note: "",
  amount: "",
  date: "2026-11-12",
};

function setup(onSubmit = vi.fn().mockResolvedValue(undefined), defaults = empty) {
  render(
    <TransactionForm
      categories={seedCategories}
      defaultValues={defaults}
      submitLabel="Save"
      onSubmit={onSubmit}
      onCancel={vi.fn()}
    />,
  );
  return { user: userEvent.setup(), onSubmit };
}

const categoryOptions = () =>
  [...(screen.getByLabelText("Category") as HTMLSelectElement).options].map(
    (o) => o.text,
  );

describe("TransactionForm", () => {
  it("submits validated values with the amount in kuruş", async () => {
    const { user, onSubmit } = setup();
    await user.type(screen.getByLabelText("Title"), "  Coffee ");
    await user.type(screen.getByLabelText("Amount (₺)"), "42,50");
    await user.selectOptions(screen.getByLabelText("Category"), "food");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onSubmit).toHaveBeenCalledWith({
      type: "EXPENSE",
      categoryId: "food",
      title: "Coffee",
      note: "",
      amount: 4250,
      date: "2026-11-12",
    });
  });

  it("shows field errors and does not submit invalid input", async () => {
    const { user, onSubmit } = setup();
    await user.type(screen.getByLabelText("Amount (₺)"), "1.005");
    await user.click(screen.getByRole("button", { name: "Save" }));

    // Each message is tied to its field, so screen readers announce it on focus.
    expect(await screen.findByLabelText("Title")).toHaveAccessibleDescription(
      "Title is required",
    );
    expect(screen.getByLabelText("Amount (₺)")).toHaveAccessibleDescription(
      "Enter an amount like 250.50",
    );
    expect(screen.getByLabelText("Category")).toHaveAccessibleDescription(
      "Select a category",
    );
    expect(screen.getByLabelText("Title")).toHaveAttribute("aria-invalid", "true");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("offers only categories of the chosen type and clears a mismatch", async () => {
    const { user } = setup(undefined, { ...empty, categoryId: "food" });
    expect(categoryOptions()).toContain("Groceries");

    await user.click(screen.getByLabelText("Income"));
    expect(categoryOptions()).toEqual(["Select a category", "Salary", "Freelance"]);
    expect(screen.getByLabelText("Category")).toHaveValue("");
  });

  it("puts a server rule violation on the right field", async () => {
    const onSubmit = vi
      .fn()
      .mockRejectedValue(
        new ApiError(
          "x",
          "http",
          422,
          errorBody("Rule", [{ path: "categoryId", message: "Pick an income category" }]),
        ),
      );
    const { user } = setup(onSubmit, {
      ...empty,
      title: "Bonus",
      amount: "100",
      categoryId: "food",
    });
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Pick an income category")).toBeInTheDocument();
    expect(screen.getByLabelText("Category")).toHaveAttribute("aria-invalid", "true");
  });

  it("shows a general message when the request fails without field issues", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError("x", "network", 0));
    const { user } = setup(onSubmit, {
      ...empty,
      title: "Bonus",
      amount: "100",
      categoryId: "food",
    });
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't reach the server",
    );
  });
});
