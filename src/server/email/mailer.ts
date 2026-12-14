/** One email to send. `text` is always present so every client can show it. */
export type Email = { to: string; subject: string; text: string; html: string };

export type Mailer = { send(email: Email): Promise<void> };

/** Sends through Resend's HTTP API (https://resend.com/docs/api-reference/emails/send-email). */
export function resendMailer(options: {
  apiKey: string;
  from: string;
  fetch?: typeof fetch;
}): Mailer {
  const send = options.fetch ?? fetch;
  return {
    async send(email) {
      const response = await send("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          authorization: `Bearer ${options.apiKey}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ from: options.from, ...email }),
      });
      if (!response.ok) {
        // The body explains the refusal (unverified domain, bad key) without the key itself.
        throw new Error(`Email not sent (${response.status}): ${await response.text()}`);
      }
    },
  };
}

/** Local development: the link is printed to the terminal running `next dev`. */
export function consoleMailer(log: (line: string) => void = console.info): Mailer {
  return {
    async send(email) {
      log(
        `\n[email] To: ${email.to}\n[email] Subject: ${email.subject}\n${email.text}\n`,
      );
    },
  };
}

/**
 * The mailer this environment can use: Resend when it is configured, the
 * terminal in development, none in a production build without Resend (the
 * reset and verification features are then switched off, not broken).
 */
export function mailerFromEnv(
  env: Record<string, string | undefined> = process.env,
): Mailer | undefined {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = env.EMAIL_FROM?.trim();
  if (apiKey && from) return resendMailer({ apiKey, from });
  if (env.NODE_ENV !== "production") return consoleMailer();
  return undefined;
}
