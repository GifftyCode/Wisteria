export type Email = { to: string; subject: string; text: string; replyTo?: string };

/** Swap this for a real provider (SES, SendGrid and so on) without touching the callers. */
export type Mailer = { send(email: Email): Promise<void> };

/**
 * Prints emails to the terminal while developing. In production it prints nothing sensitive,
 * because these messages contain links that can take over an account.
 */
export function consoleMailer(production: boolean): Mailer {
  return {
    async send({ to, subject, text, replyTo }) {
      if (production) {
        console.error("Email not sent: no email provider is configured.");
        return;
      }
      console.log(`\n--- Email to ${to} ---\n${replyTo ? `Reply to: ${replyTo}\n` : ""}Subject: ${subject}\n\n${text}\n---\n`);
    },
  };
}
