/** The team's side of an offer. The candidate's words are in `tracker.ts`. */
export const offerStatuses = {
  draft: { label: "Draft", tone: "lilac" },
  pending_approval: { label: "Waiting for approval", tone: "honey" },
  approved: { label: "Approved, not sent", tone: "sage" },
  sent: { label: "Waiting for their answer", tone: "honey" },
  accepted: { label: "Accepted", tone: "sage" },
  declined: { label: "Declined", tone: "blush" },
  withdrawn: { label: "Withdrawn", tone: "blush" },
} as const;

/** How many days a new offer is open for, unless changed. */
export const daysToAnswer = 7;
