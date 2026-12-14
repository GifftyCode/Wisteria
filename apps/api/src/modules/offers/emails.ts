import { env } from "../../env.js";
import type { Email } from "../../mail/mailer.js";

const candidate = (id: string) => `${env.WEB_ORIGIN}/candidates/${id}`;

// No figures in any of these: email is forwarded and stored in many places.
export const offerEmail = (to: string, company: string, job: string, tracker: string, replyTo: string): Email => ({
  to,
  onBehalfOf: company,
  replyTo,
  subject: `Your offer from ${company}`,
  text: `Hello,

${company} would like to offer you the role of ${job}.

Read the offer and reply to it here. The link is private to you, so please do not forward it:
${tracker}

Sent by ${env.APP_NAME} on behalf of ${company}.`,
});

export const approvalEmail = (to: string, company: string, job: string, applicationId: string): Email => ({
  to,
  onBehalfOf: company,
  subject: `An offer for ${job} needs your approval`,
  text: `Hello,

An offer for ${job} is waiting for your approval:
${candidate(applicationId)}`,
});

export const answerEmail = (
  to: string,
  company: string,
  job: string,
  applicationId: string,
  accepted: boolean,
): Email => ({
  to,
  onBehalfOf: company,
  subject: `Offer ${accepted ? "accepted" : "declined"}: ${job}`,
  text: `Hello,

Your offer for ${job} was ${accepted ? "accepted" : "declined"}.
${candidate(applicationId)}`,
});
