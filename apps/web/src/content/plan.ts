/** Words for the plan card in Settings and the notice shown as a trial runs out. */
export const planContent = {
  title: "Your plan",
  jobs: "Active jobs",
  members: "Team members",
  unlimited: "no limit",
  invited: (count: number) => `${count} ${count === 1 ? "invitation" : "invitations"} waiting`,
  daysLeft: (days: number) => `${days} ${days === 1 ? "day" : "days"} left in your free trial.`,
  trialOver:
    "Your free trial has ended. Everything you added is safe, but your jobs are off your careers page and you can't publish or invite people until a plan is chosen.",
  compare: "Compare plans",
  /** The notice appears across the app once this few days remain. */
  warnFromDays: 3,
};
