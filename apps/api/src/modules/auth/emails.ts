import { env } from "../../env.js";
import type { Email } from "../../mail/mailer.js";

type Recipient = { name: string; email: string };

// The token travels after "#", which browsers never send to servers, so it stays out of access logs.
const link = (path: string, token: string) => `${env.WEB_ORIGIN}${path}#token=${token}`;

export const verificationEmail = (user: Recipient, token: string): Email => ({
  to: user.email,
  subject: `Confirm your email for ${env.APP_NAME}`,
  text: `Hello ${user.name},

Please confirm this email address:
${link("/verify-email", token)}

The link works once and expires in 24 hours. If you did not create an account, ignore this message.`,
});

export const passwordResetEmail = (user: Recipient, token: string): Email => ({
  to: user.email,
  subject: `Reset your ${env.APP_NAME} password`,
  text: `Hello ${user.name},

Choose a new password here:
${link("/reset-password", token)}

The link works once and expires in 1 hour. If you did not ask for it, ignore this message; your password is unchanged.`,
});
