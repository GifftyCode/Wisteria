import { salaryPeriods } from "../content/jobs";
import type { Job } from "./session";

type Salary = Pick<Job, "salaryMin" | "salaryMax" | "currency" | "salaryPeriod">;

export function formatSalary({ salaryMin, salaryMax, currency, salaryPeriod }: Salary) {
  if (salaryMin === null && salaryMax === null) return "Salary not stated";

  const money = new Intl.NumberFormat(currency === "NGN" ? "en-NG" : "en", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  });
  const period = salaryPeriods[salaryPeriod];

  if (salaryMin === null) return `Up to ${money.format(salaryMax!)} ${period}`;
  if (salaryMax === null) return `From ${money.format(salaryMin)} ${period}`;
  if (salaryMin === salaryMax) return `${money.format(salaryMin)} ${period}`;
  return `${money.format(salaryMin)} to ${money.format(salaryMax)} ${period}`;
}

/** A calendar date such as 2026-12-31, which must not shift with the viewer's time zone. */
export const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export function formatPlace({ city, country }: Pick<Job, "city" | "country">) {
  const countryName = country ? new Intl.DisplayNames(["en"], { type: "region" }).of(country) : null;
  return [city, countryName].filter(Boolean).join(", ");
}

/** The day something happened, from a full timestamp. */
export const formatMoment = (timestamp: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(timestamp));

/** How long a candidate has been at their current stage. */
export function waitingSince(timestamp: string, now: Date) {
  const days = Math.floor((now.getTime() - new Date(timestamp).getTime()) / 86_400_000);
  if (days < 1) return "Here since today";
  return `Here for ${days} ${days === 1 ? "day" : "days"}`;
}

/** The calendar date, as 2026-12-31, a number of days on from `now` where the company is. */
export const daysFrom = (now: Date, days: number, timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(now.getTime() + days * 86_400_000));
