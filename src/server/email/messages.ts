import type { Locale } from "@/i18n/config";
import type { Email } from "./mailer";

type Content = { subject: string; intro: string; action: string; outro: string };

const RESET: Record<Locale, Content> = {
  tr: {
    subject: "FinPilot şifrenizi sıfırlayın",
    intro: "FinPilot hesabınız için şifre sıfırlama isteği aldık.",
    action: "Yeni şifre belirle",
    outro:
      "Bu bağlantı 1 saat geçerlidir. İsteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz; şifreniz değişmez.",
  },
  en: {
    subject: "Reset your FinPilot password",
    intro: "We received a request to reset the password for your FinPilot account.",
    action: "Choose a new password",
    outro:
      "This link is valid for 1 hour. If you didn't ask for it, ignore this email; your password stays the same.",
  },
};

const VERIFY: Record<Locale, Content> = {
  tr: {
    subject: "FinPilot e-posta adresinizi doğrulayın",
    intro: "FinPilot'a hoş geldiniz! Bu adresin size ait olduğunu doğrulayın.",
    action: "E-postamı doğrula",
    outro:
      "Bu bağlantı 24 saat geçerlidir. Hesabı siz oluşturmadıysanız bu e-postayı yok sayabilirsiniz.",
  },
  en: {
    subject: "Verify your FinPilot email address",
    intro: "Welcome to FinPilot! Confirm that this address belongs to you.",
    action: "Verify my email",
    outro:
      "This link is valid for 24 hours. If you didn't create an account, ignore this email.",
  },
};

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function render(content: Content, to: string, name: string, url: string): Email {
  const greeting = name.trim() ? `${name.trim()},` : "";
  const text = [
    greeting,
    content.intro,
    "",
    `${content.action}: ${url}`,
    "",
    content.outro,
  ]
    .filter((line, i) => i > 0 || line)
    .join("\n");
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:480px">
${greeting ? `<p>${escape(greeting)}</p>` : ""}<p>${escape(content.intro)}</p>
<p><a href="${escape(url)}" style="display:inline-block;background:#16a34a;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">${escape(content.action)}</a></p>
<p style="color:#555;font-size:13px">${escape(content.outro)}</p>
<p style="color:#555;font-size:13px;word-break:break-all">${escape(url)}</p>
</div>`;
  return { to, subject: content.subject, text, html };
}

export function resetPasswordEmail(
  locale: Locale,
  user: { email: string; name: string },
  url: string,
): Email {
  return render(RESET[locale], user.email, user.name, url);
}

export function verifyEmailEmail(
  locale: Locale,
  user: { email: string; name: string },
  url: string,
): Email {
  return render(VERIFY[locale], user.email, user.name, url);
}
