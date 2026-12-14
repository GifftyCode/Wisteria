import { env } from "../../env.js";
import type { Email } from "../../mail/mailer.js";

// The candidate is not named: the link shows what the reader is allowed to see.
export const panelEmail = (
  to: string,
  company: string,
  job: string,
  when: string,
  id: string,
  cancelled = false,
): Email => ({
  to,
  onBehalfOf: company,
  subject: `${cancelled ? "Cancelled: interview" : "Interview"} for ${job}, ${when}`,
  text: cancelled
    ? `Hello,

The interview for ${job} on ${when} has been cancelled.`
    : `Hello,

You are on the panel for a ${job} interview on ${when}.

Details, CV and your scorecard:
${env.WEB_ORIGIN}/interviews/${id}`,
});
