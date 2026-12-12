/** Words on the public careers pages that candidates see. */
export const careers = {
  intro: (company: string) => `Find your place at ${company}.`,
  noJobs: { title: "No open roles right now", text: "Please check back soon." },
  noMatches: { title: "Nothing matches that", text: "Try fewer words or clear the filters." },
  applyLink: "Apply for this role",
  form: {
    title: "Apply",
    action: "Send my application",
    pending: "Sending…",
    checkFields: "Please check the highlighted fields",
    tooLarge: "Your CV must be under 5 MB",
    sentTitle: "Application sent",
    sentText: (company: string) => `Thank you. We have emailed you a confirmation, and ${company} will be in touch.`,
  },
};
