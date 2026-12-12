import type { Job } from "@/lib/session";

type Options<T extends string> = Record<T, string>;

export const employmentTypes: Options<Job["employmentType"]> = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  internship: "Internship",
  temporary: "Temporary",
  freelance: "Freelance",
};

export const workArrangements: Options<Job["workArrangement"]> = {
  on_site: "On-site",
  hybrid: "Hybrid",
  remote: "Remote",
};

export const experienceLevels: Options<Job["experienceLevel"]> = {
  entry: "Entry level",
  mid: "Mid level",
  senior: "Senior",
  lead: "Lead",
};

export const salaryPeriods: Options<Job["salaryPeriod"]> = { month: "a month", year: "a year" };

export const jobStatuses = {
  draft: { label: "Draft", tone: "honey" },
  published: { label: "Published", tone: "sage" },
  closed: { label: "Closed", tone: "lilac" },
} as const;

export const toOptions = (record: Record<string, string>) =>
  Object.entries(record).map(([value, label]) => ({ value, label }));
