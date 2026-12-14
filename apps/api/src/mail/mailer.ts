import { createTransport } from "nodemailer";
import { env } from "../env.js";
import { HttpError } from "../http/errors.js";

export type Email = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
  /** The company a message is for, shown as the sender's name. */
  onBehalfOf?: string;
};

/** Everything that sends email goes through this, so providers can change without touching callers. */
export type Mailer = { send(email: Email): Promise<void> };

/** Prints emails to the terminal while developing. */
export function consoleMailer(): Mailer {
  return {
    async send({ to, subject, text, replyTo }) {
      console.log(`\n--- Email to ${to} ---\n${replyTo ? `Reply to: ${replyTo}\n` : ""}Subject: ${subject}\n\n${text}\n---\n`);
    },
  };
}

type SmtpOptions = { url: string; from: string; appName: string; requireTLS: boolean };

/** Works with any provider that offers SMTP, such as Amazon SES, Postmark or Resend. */
export function smtpMailer({ url, from, appName, requireTLS }: SmtpOptions): Mailer {
  const transport = createTransport({
    url,
    requireTLS,
    // A provider that hangs must not hold a request open for minutes.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  return {
    async send({ to, subject, text, replyTo, onBehalfOf }) {
      const name = onBehalfOf ? `${onBehalfOf} via ${appName}` : appName;
      try {
        await transport.sendMail({ from: { name, address: from }, to, replyTo, subject, text });
      } catch (error) {
        // Provider errors can quote addresses and message text, so only the codes are logged.
        const { code, responseCode } = error as { code?: string; responseCode?: number };
        console.error(`Email not sent: ${code ?? "unknown error"}${responseCode ? ` ${responseCode}` : ""}`);
        throw new HttpError(502, "We could not send the email. Please try again shortly.");
      }
    },
  };
}

export const createMailer = (): Mailer =>
  env.SMTP_URL
    ? smtpMailer({
        url: env.SMTP_URL,
        from: env.MAIL_FROM!,
        appName: env.APP_NAME,
        requireTLS: env.NODE_ENV === "production",
      })
    : consoleMailer();
