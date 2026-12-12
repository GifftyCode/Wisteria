import { formatPlace } from "./job-format";
import type { PublicJob } from "./careers";

export type Filters = { search: string; department: string; arrangement: string; type: string };

export const noFilters: Filters = { search: "", department: "", arrangement: "", type: "" };

const normalise = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Every word typed must appear somewhere in the title, department or place. */
export function filterJobs<T extends Pick<PublicJob, "title" | "department" | "city" | "country" | "workArrangement" | "employmentType">>(
  jobs: T[],
  { search, department, arrangement, type }: Filters,
) {
  const words = normalise(search).split(/\s+/).filter(Boolean);

  return jobs.filter((job) => {
    const haystack = normalise(`${job.title} ${job.department ?? ""} ${formatPlace(job)}`);
    return (
      words.every((word) => haystack.includes(word)) &&
      (!department || job.department === department) &&
      (!arrangement || job.workArrangement === arrangement) &&
      (!type || job.employmentType === type)
    );
  });
}
