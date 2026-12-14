// @vitest-environment jsdom
import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithClient } from "@/test/render";
import { ForgotPasswordForm } from "./forgot-password-form";
import { ResetPasswordForm } from "./reset-password-form";

const search = vi.hoisted(() => ({ current: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(search.current),
}));

const client = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));
vi.mock("@/lib/session/auth-client", () => ({ authClient: client }));

beforeEach(() => {
  client.requestPasswordReset.mockReset().mockResolvedValue({ error: null });
  client.resetPassword.mockReset().mockResolvedValue({ error: null });
});

describe("ForgotPasswordForm", () => {
  it("asks for a link back to this language's reset page and confirms neutrally", async () => {
    const { user } = renderWithClient(<ForgotPasswordForm />, { locale: "tr" });
    await user.type(screen.getByLabelText("E-posta"), "ada@example.com");
    await user.click(screen.getByRole("button", { name: "Bağlantı gönder" }));
    expect(client.requestPasswordReset).toHaveBeenCalledWith({
      email: "ada@example.com",
      redirectTo: "/tr/reset-password",
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "ada@example.com adresine ait bir hesap varsa",
    );
  });

  it("validates the address before sending", async () => {
    const { user } = renderWithClient(<ForgotPasswordForm />);
    await user.type(screen.getByLabelText("Email"), "not-an-email");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(screen.getByText("Enter a valid email address")).toBeInTheDocument();
    expect(client.requestPasswordReset).not.toHaveBeenCalled();
  });
});

describe("ResetPasswordForm", () => {
  it("sets the new password with the token from the link", async () => {
    search.current = "token=abc123";
    const { user } = renderWithClient(<ResetPasswordForm />);
    await user.type(screen.getByLabelText("New password"), "brand new pass");
    await user.type(screen.getByLabelText("Repeat new password"), "brand new pass");
    await user.click(screen.getByRole("button", { name: "Save new password" }));
    expect(client.resetPassword).toHaveBeenCalledWith({
      newPassword: "brand new pass",
      token: "abc123",
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Your password has been changed",
    );
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/en/login",
    );
  });

  it("refuses two different passwords", async () => {
    search.current = "token=abc123";
    const { user } = renderWithClient(<ResetPasswordForm />);
    await user.type(screen.getByLabelText("New password"), "brand new pass");
    await user.type(screen.getByLabelText("Repeat new password"), "brand new pas");
    await user.click(screen.getByRole("button", { name: "Save new password" }));
    expect(screen.getByText("The passwords do not match")).toBeInTheDocument();
    expect(client.resetPassword).not.toHaveBeenCalled();
  });

  it.each(["", "error=INVALID_TOKEN"])(
    "offers a new link when the link is bad (%j)",
    (query) => {
      search.current = query;
      renderWithClient(<ResetPasswordForm />);
      expect(screen.getByRole("alert")).toHaveTextContent("invalid or has expired");
      expect(screen.getByRole("link", { name: "Ask for a new link" })).toHaveAttribute(
        "href",
        "/en/forgot-password",
      );
    },
  );

  it("explains an expired token reported on submit", async () => {
    search.current = "token=old";
    client.resetPassword.mockResolvedValue({
      error: { status: 400, code: "INVALID_TOKEN" },
    });
    const { user } = renderWithClient(<ResetPasswordForm />);
    await user.type(screen.getByLabelText("New password"), "brand new pass");
    await user.type(screen.getByLabelText("Repeat new password"), "brand new pass");
    await user.click(screen.getByRole("button", { name: "Save new password" }));
    expect(screen.getByRole("alert")).toHaveTextContent("invalid or has expired");
  });
});
