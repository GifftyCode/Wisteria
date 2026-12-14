/** Words on the public careers pages that candidates see. */
export const careers = {
  replyPromise: (company: string, days: number) => `${company} aims to reply within ${days} ${days === 1 ? "day" : "days"}.`,
  intro: (company: string) => `Find your place at ${company}.`,
  noJobs: { title: "No open roles right now", text: "Please check back soon." },
  noMatches: { title: "Nothing matches that", text: "Try fewer words or clear the filters." },
  applyLink: "Apply for this role",
  form: {
    title: "Apply",
    action: "Send my application",
    privacyLink: "How your details are handled",
    pending: "Sending…",
    checkFields: "Please check the highlighted fields",
    tooLarge: "Your CV must be under 5 MB",
    sentTitle: "Application sent",
    sentText: (company: string) => `Thank you. We have emailed you a confirmation with a private link to follow your application. ${company} will be in touch.`,
  },
};
