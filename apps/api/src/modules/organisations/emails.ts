import { env } from "../../env.js";
import type { Email } from "../../mail/mailer.js";

export const invitationEmail = (to: string, inviter: string, company: string, token: string): Email => ({
  to,
  onBehalfOf: company,
  subject: `${inviter} invited you to ${company} on ${env.APP_NAME}`,
  text: `Hello,

${inviter} invited you to join ${company} on ${env.APP_NAME}.

Accept the invitation:
${env.WEB_ORIGIN}/invite#token=${token}

The link works once and expires in 7 days. If you were not expecting it, ignore this message.`,
});
