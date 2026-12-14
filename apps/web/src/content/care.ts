/** Candidate Care: the reply promise, and the messages the team starts from. */

/** Choices on the settings page. Null switches the promise off. */
export const replyDayOptions = [3, 5, 7, 10, 14, 21, 30];

/** Today's list shows replies that are overdue or due within this many days. */
export const lookAheadDays = 3;

export type TemplateId = "update" | "shortlisted" | "interview" | "rejection";

/**
 * `closes` marks a final answer, after which nothing more is owed.
 * {name}, {job} and {company} are filled in, and {when} and {where} from the next interview. Parts in [square brackets] are for the sender to write.
 */
export const messageTemplates: Record<TemplateId, { label: string; closes: boolean; subject: string; body: string }> = {
  update: {
    label: "An update",
    closes: false,
    subject: "Your application for {job}",
    body: `Hello {name},

Thank you for applying for {job} at {company}. We are still reviewing applications, and we will be in touch again soon.

Kind regards`,
  },
  shortlisted: {
    label: "Shortlisted",
    closes: false,
    subject: "Good news about your application for {job}",
    body: `Hello {name},

We are pleased to tell you that you have been shortlisted for {job} at {company}. We will write soon about what happens next.

Kind regards`,
  },
  interview: {
    label: "Invitation to interview",
    closes: false,
    subject: "Interview for {job}",
    body: `Hello {name},

We would like to meet you about {job} at {company}.

When: {when}
Where: {where}

Please reply to confirm, or to suggest another time.

Kind regards`,
  },
  rejection: {
    label: "Not going forward",
    closes: true,
    subject: "Your application for {job}",
    body: `Hello {name},

Thank you for the time you gave to your application for {job} at {company}. We have decided not to take it further this time.

We wish you well, and we would be glad to hear from you about future roles.

Kind regards`,
  },
};

export type TemplateValues = { name: string; job: string; company: string; when: string; where: string };

export const fillTemplate = (text: string, values: TemplateValues) =>
  text.replace(/\{(name|job|company|when|where)\}/g, (_, key: keyof TemplateValues) => values[key]);

/** The template that suits where the person is now. */
export function suggestedTemplate(stage: string): TemplateId {
  if (stage === "rejected") return "rejection";
  if (stage === "shortlisted") return "shortlisted";
  if (stage === "interview") return "interview";
  return "update";
}
