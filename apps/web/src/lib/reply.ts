/** A calendar day number in the company's time zone, so "today" means their today. */
const dayIn = (timeZone: string, date: Date) =>
  Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date)) /
  86_400_000;

const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;

export function replyDue(dueAt: string, now: Date, timeZone: string) {
  const left = dayIn(timeZone, new Date(dueAt)) - dayIn(timeZone, now);
  if (left < 0) return { left, label: `${days(-left)} overdue`, tone: "blush" as const };
  if (left === 0) return { left, label: "Reply due today", tone: "honey" as const };
  if (left === 1) return { left, label: "Reply due tomorrow", tone: "lilac" as const };
  return { left, label: `Reply due in ${days(left)}`, tone: "lilac" as const };
}
