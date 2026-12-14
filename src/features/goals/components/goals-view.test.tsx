// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithClient } from "@/test/render";
import { GoalsView } from "./goals-view";

const card = (name: string) =>
  screen.getByRole("heading", { name, level: 3 }).closest("li")!;

async function render() {
  const onMessage = vi.fn();
  const result = renderWithClient(<GoalsView onMessage={onMessage} />);
  await screen.findByRole("list", { name: "Goals" });
  return { onMessage, ...result };
}

async function fill(dialog: HTMLElement, label: string, value: string) {
  const { default: userEvent } = await import("@testing-library/user-event");
  const user = userEvent.setup();
  const input = within(dialog).getByLabelText(label);
  await user.clear(input);
  if (value) await user.type(input, value);
}

describe("GoalsView", () => {
  it("shows each goal's state, schedule and next step", async () => {
    await render();

    expect(card("Emergency fund")).toHaveTextContent("On track");
    expect(card("Emergency fund")).toHaveTextContent("Due 30 Apr 2027 · 6 months left");
    expect(card("Emergency fund")).toHaveTextContent(
      "Save ₺4.166,67 a month to finish on time.",
    );

    expect(card("Summer holiday")).toHaveTextContent("Behind schedule");
    expect(card("Summer holiday")).toHaveTextContent(
      "A steady pace would have ₺6.776,55 by now.",
    );

    expect(card("New laptop")).toHaveTextContent("Completed");
    expect(card("New laptop")).toHaveTextContent("Goal reached.");

    expect(card("Wedding gift")).toHaveTextContent("No deadline");
    expect(within(card("Wedding gift")).getByRole("meter")).toHaveAttribute(
      "aria-valuetext",
      "₺1.000,00 of ₺3.000,00, 33%",
    );
  });

  it("adds money to a goal and shows the new state", async () => {
    const { user, onMessage } = await render();

    await user.click(screen.getByRole("button", { name: "Add money to Summer holiday" }));
    const dialog = screen.getByRole("dialog", { name: "Add money to Summer holiday" });
    await fill(dialog, "Amount (₺)", "4000");
    await fill(dialog, "Date", "2026-11-14");
    await user.click(within(dialog).getByRole("button", { name: "Add money" }));

    await waitFor(() => expect(card("Summer holiday")).toHaveTextContent("On track"));
    expect(onMessage).toHaveBeenCalledWith("Added ₺4.000,00 to “Summer holiday”.");
  });

  it("shows the server's reason when the date is in the future", async () => {
    const { user } = await render();

    await user.click(screen.getByRole("button", { name: "Add money to Wedding gift" }));
    const dialog = screen.getByRole("dialog", { name: "Add money to Wedding gift" });
    await fill(dialog, "Amount (₺)", "100");
    await fill(dialog, "Date", "2026-12-01");
    await user.click(within(dialog).getByRole("button", { name: "Add money" }));

    await waitFor(() =>
      expect(within(dialog).getByLabelText("Date")).toHaveAccessibleDescription(
        "The date can't be in the future",
      ),
    );
  });

  it("creates a goal without a deadline", async () => {
    const { user, onMessage } = await render();

    await user.click(screen.getByRole("button", { name: "Add goal" }));
    const dialog = screen.getByRole("dialog", { name: "Add goal" });
    await fill(dialog, "Name", "Camera");
    await fill(dialog, "Target (₺)", "15000");
    await user.click(within(dialog).getByRole("button", { name: "Add goal" }));

    await waitFor(() => expect(card("Camera")).toHaveTextContent("No deadline"));
    expect(card("Camera")).toHaveTextContent(
      "₺15.000,00 to go. Add a target date to get a monthly plan.",
    );
    expect(onMessage).toHaveBeenCalledWith("Added “Camera”.");
  });

  it("deletes a goal after confirmation", async () => {
    const { user } = await render();

    await user.click(screen.getByRole("button", { name: "Delete New laptop" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Delete goal?" })).getByRole("button", {
        name: "Delete",
      }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "New laptop" })).toBeNull(),
    );
  });
});
