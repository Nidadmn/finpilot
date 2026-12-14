import { describe, expect, it, vi } from "vitest";
import { localeFromLink } from "./locale";
import { consoleMailer, mailerFromEnv, resendMailer } from "./mailer";
import { resetPasswordEmail, verifyEmailEmail } from "./messages";

describe("resendMailer", () => {
  it("posts the email to Resend with the key and sender", async () => {
    const fetch = vi.fn(async () => new Response("{}", { status: 200 }));
    await resendMailer({ apiKey: "re_test", from: "FinPilot <a@b.dev>", fetch }).send({
      to: "u@example.com",
      subject: "Hi",
      text: "t",
      html: "<p>t</p>",
    });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer re_test");
    expect(JSON.parse(String(init.body))).toMatchObject({
      from: "FinPilot <a@b.dev>",
      to: "u@example.com",
      subject: "Hi",
    });
  });

  it("fails loudly when Resend refuses", async () => {
    const fetch = vi.fn(async () => new Response("domain not verified", { status: 403 }));
    await expect(
      resendMailer({ apiKey: "k", from: "f", fetch }).send({
        to: "u",
        subject: "s",
        text: "t",
        html: "h",
      }),
    ).rejects.toThrow("Email not sent (403): domain not verified");
  });
});

describe("mailerFromEnv", () => {
  it("uses Resend when configured, the terminal in development, nothing in production", () => {
    expect(
      mailerFromEnv({ RESEND_API_KEY: "k", EMAIL_FROM: "f", NODE_ENV: "production" }),
    ).toBeDefined();
    expect(mailerFromEnv({ NODE_ENV: "development" })).toBeDefined();
    expect(mailerFromEnv({ NODE_ENV: "production" })).toBeUndefined();
    expect(
      mailerFromEnv({ RESEND_API_KEY: "k", NODE_ENV: "production" }),
    ).toBeUndefined();
  });
});

describe("consoleMailer", () => {
  it("prints the link so it can be clicked from the terminal", async () => {
    const lines: string[] = [];
    await consoleMailer((l) => lines.push(l)).send({
      to: "u@example.com",
      subject: "Reset",
      text: "Open https://x/y",
      html: "",
    });
    expect(lines.join("\n")).toContain("https://x/y");
  });
});

describe("email content", () => {
  it("picks the language from the link's callback page", () => {
    expect(
      localeFromLink("http://h/api/auth/verify-email?token=t&callbackURL=%2Fen%3Fx%3D1"),
    ).toBe("en");
    expect(
      localeFromLink(
        "http://h/api/auth/reset-password/t?callbackURL=%2Ftr%2Freset-password",
      ),
    ).toBe("tr");
    expect(localeFromLink("http://h/api/auth/verify-email?token=t")).toBe("tr");
    expect(localeFromLink("not a url")).toBe("tr");
  });

  it("writes both languages and escapes the user's name in HTML", () => {
    const user = { email: "u@example.com", name: "<b>Ada</b>" };
    const tr = resetPasswordEmail("tr", user, "https://site/link?a=1&b=2");
    expect(tr.subject).toBe("FinPilot şifrenizi sıfırlayın");
    expect(tr.text).toContain("https://site/link?a=1&b=2");
    expect(tr.html).not.toContain("<b>Ada</b>");
    expect(tr.html).toContain("&#60;b&#62;Ada");
    expect(tr.html).toContain('href="https://site/link?a=1&#38;b=2"');
    expect(verifyEmailEmail("en", user, "https://x").subject).toBe(
      "Verify your FinPilot email address",
    );
  });
});
