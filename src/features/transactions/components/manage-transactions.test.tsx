// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw/http";
import { describe, expect, it, vi } from "vitest";
import { server } from "@/mocks/server";
import { renderWithClient } from "@/test/render";
import { ManageTransactions } from "./manage-transactions";

function setup() {
  const onMessage = vi.fn();
  const view = renderWithClient(
    <ManageTransactions
      filters={{}}
      onFiltersChange={() => {}}
      onClearFilters={() => {}}
      onMessage={onMessage}
    />,
  );
  return { ...view, onMessage };
}

/** Holds a request until the test calls release(). */
function gate() {
  let release!: () => void;
  const opened = new Promise<void>((resolve) => (release = resolve));
  return { opened, release };
}

describe("ManageTransactions", () => {
  it("edits a transaction, showing the stored amount in the form", async () => {
    const { user, onMessage } = setup();
    await user.click(
      await screen.findByRole("button", { name: "Edit Grocery Shopping, 12 Nov 2026" }),
    );

    const dialog = screen.getByRole("dialog", { name: "Edit transaction" });
    expect(within(dialog).getByLabelText("Amount (₺)")).toHaveValue("1430.25");

    const title = within(dialog).getByLabelText("Title");
    await user.clear(title);
    await user.type(title, "Big grocery run");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Big grocery run")).toBeInTheDocument();
    expect(onMessage).toHaveBeenCalledWith("Saved “Big grocery run”.");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("removes the row immediately, before the server answers", async () => {
    const { opened, release } = gate();
    server.use(
      http.delete("*/api/transactions/:id", async () => {
        await opened;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user, onMessage } = setup();
    await user.click(
      await screen.findByRole("button", { name: "Delete Concert Ticket, 13 Nov 2026" }),
    );
    await user.click(
      within(screen.getByRole("dialog", { name: "Delete transaction?" })).getByRole(
        "button",
        {
          name: "Delete",
        },
      ),
    );

    // The request is still held, yet the row is already gone.
    await waitFor(() =>
      expect(screen.queryByText("Concert Ticket")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Showing", { exact: false })).toHaveTextContent("of 14");
    expect(onMessage).not.toHaveBeenCalled();

    release();
    await waitFor(() =>
      expect(onMessage).toHaveBeenCalledWith("Deleted “Concert Ticket”."),
    );
  });

  it("puts the row back and explains when the delete fails", async () => {
    server.use(
      http.delete("*/api/transactions/:id", () => HttpResponse.json({}, { status: 500 })),
    );
    const { user, onMessage } = setup();
    await user.click(
      await screen.findByRole("button", { name: "Delete Concert Ticket, 13 Nov 2026" }),
    );
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() =>
      expect(onMessage).toHaveBeenCalledWith(
        expect.stringContaining("Couldn't delete “Concert Ticket”"),
      ),
    );
    expect(onMessage.mock.calls[0]?.[0]).toContain("It has been restored.");
    expect(await screen.findByText("Concert Ticket")).toBeInTheDocument();
    expect(screen.getByText("Showing", { exact: false })).toHaveTextContent("of 15");
  });

  it("keeps the row when the user cancels", async () => {
    const { user } = setup();
    await user.click(
      await screen.findByRole("button", { name: "Delete Concert Ticket, 13 Nov 2026" }),
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Concert Ticket")).toBeInTheDocument();
  });
});
