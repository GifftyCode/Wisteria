/** Words on the candidate's own tracker page. */
export const tracker = {
  title: "Your application",
  applied: (date: string) => `Sent on ${date}`,
  /** The journey, in order. */
  steps: {
    received: "Application received",
    review: "Being reviewed",
    interview: "Interview",
    decision: "Decision",
  },
  replyBy: (date: string) => `You should hear from us by ${date}.`,
  replyLate: (date: string) => `We said you would hear from us by ${date}, and you have not yet. We are sorry for the wait.`,
  open: "We will email you when there is news.",
  outcomes: {
    hired: { title: "You got the job", text: "Congratulations, and welcome." },
    not_going_forward: {
      title: "Not going forward this time",
      text: "Thank you for the time you gave this. We wish you well.",
    },
    withdrawn: { title: "You withdrew this application", text: "Thank you for letting us know." },
  },
  withdraw: {
    start: "Withdraw my application",
    warning: "The team will stop considering you for this role. You cannot undo this here.",
    confirm: "Yes, withdraw",
    cancel: "Keep my application",
  },
  otherRoles: "See other open roles",
};
