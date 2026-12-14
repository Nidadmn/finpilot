// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { THEME_STORAGE_KEY } from "@/lib/theme/theme";
import { renderWithClient } from "@/test/render";
import { ThemeSwitch } from "./theme-switch";

afterEach(() => {
  localStorage.clear();
  document.documentElement.className = "";
});

describe("ThemeSwitch", () => {
  it("follows the system until a theme is picked", () => {
    renderWithClient(<ThemeSwitch />);
    expect(screen.getByRole("radio", { name: "System" })).toBeChecked();
  });

  it("applies and remembers the choice", async () => {
    const { user } = renderWithClient(<ThemeSwitch />);
    await user.click(screen.getByRole("radio", { name: "Dark" }));
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "Light" }));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");
  });

  it("is labelled in the UI language", () => {
    renderWithClient(<ThemeSwitch />, { locale: "tr" });
    expect(screen.getByRole("radiogroup", { name: "Tema" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Koyu" })).toBeInTheDocument();
  });
});
