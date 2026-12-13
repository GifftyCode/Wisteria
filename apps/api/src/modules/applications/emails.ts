import { env } from "../../env.js";
import type { Email } from "../../mail/mailer.js";

// Nothing the applicant typed goes into these, so the form cannot be used to send messages to strangers.
export const applicationReceivedEmail = (to: string, company: string, job: string, replyDays: number | null): Email => ({
  to,
  subject: `Your application to ${company}`,
  text: `Hello,

${company} has received your application for ${job}. ${
    replyDays === null
      ? "They will be in touch about what happens next."
      : `They aim to reply within ${replyDays} ${replyDays === 1 ? "day" : "days"}.`
  }

Sent by ${env.APP_NAME} on behalf of ${company}.`,
});

export const alreadyAppliedEmail = (to: string, company: string, job: string): Email => ({
  to,
  subject: `Your application to ${company}`,
  text: `Hello,

We already have your application for ${job} at ${company}, so nothing has changed. There is no need to send it again.

If this was not you, you can ignore this message.

Sent by ${env.APP_NAME} on behalf of ${company}.`,
});

/** Written and reviewed by a member of the team. Replies go straight back to them. */
export const candidateMessageEmail = (
  to: string,
  company: string,
  subject: string,
  body: string,
  sender: { name: string; email: string },
): Email => ({
  to,
  subject,
  replyTo: sender.email,
  text: `${body}

--
Sent by ${env.APP_NAME} on behalf of ${company}. Reply to this email to reach ${sender.name}.`,
});
