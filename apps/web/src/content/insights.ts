/** Words and choices on the Insights page. */
export const insightsContent = {
  title: "Insights",
  subtitle: (company: string) => `How hiring is going at ${company}.`,
  periods: [
    { value: "30", label: "30 days" },
    { value: "90", label: "90 days" },
    { value: "365", label: "12 months" },
    { value: "all", label: "All time" },
  ],
  defaultPeriod: "90",
  note: "Based on the applications received in this period.",
  empty: {
    title: "No applications in this period",
    text: "Once people apply, you will see how long hiring takes and where candidates drop off.",
  },
  stats: {
    applications: "Applications",
    daysToHire: "Time to hire",
    daysToHireNote: "Median, from applying to hired",
    noHires: "No hires yet",
    daysToFirstReply: "Time to first reply",
    firstReplyNote: (replied: number, total: number) => `Median. ${replied} of ${total} have had a reply`,
    noReplies: "No replies yet",
    offers: "Offers accepted",
    offersNote: (accepted: number, answered: number) => `${accepted} of ${answered} answered offers`,
    noOffers: "No offers answered yet",
  },
  funnel: {
    title: "Where candidates get to",
    text: "How many applications reached each step. A skipped step counts as passed.",
    steps: { applied: "Applied", shortlisted: "Shortlisted", interview: "Interview", offer: "Offer", hired: "Hired" },
  },
  jobs: {
    title: "By job",
    columns: { job: "Job", applications: "Applications", hired: "Hired", daysToHire: "Time to hire" },
  },
};
