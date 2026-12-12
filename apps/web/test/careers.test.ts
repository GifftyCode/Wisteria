import { describe, expect, it } from "vitest";
import type { PublicJob } from "../src/lib/careers";
import { filterJobs, noFilters } from "../src/lib/job-filters";
import { jobPosting, scriptJson } from "../src/lib/job-posting";

const job: PublicJob = {
  id: "1",
  title: "Frontend Developer",
  department: "Product",
  employmentType: "full_time",
  workArrangement: "hybrid",
  experienceLevel: "mid",
  country: "NG",
  city: "Lagos",
  salaryMin: 600_000,
  salaryMax: 900_000,
  currency: "NGN",
  salaryPeriod: "month",
  description: "Build things.",
  requirements: ["React"],
  positions: 1,
  closesOn: null,
  publishedAt: "2026-12-01T09:00:00.000Z",
};
const designer: PublicJob = { ...job, id: "2", title: "Designer", department: "Brand", workArrangement: "remote" };
const titles = (filters: Partial<typeof noFilters>) =>
  filterJobs([job, designer], { ...noFilters, ...filters }).map((found) => found.title);

describe("job filters", () => {
  it("shows everything until something is chosen", () => {
    expect(titles({})).toEqual(["Frontend Developer", "Designer"]);
  });

  it("matches every word, in any order, including the country name", () => {
    expect(titles({ search: "nigeria FRONT" })).toEqual(["Frontend Developer"]);
    expect(titles({ search: "lagos accountant" })).toEqual([]);
  });

  it("combines filters", () => {
    expect(titles({ arrangement: "remote" })).toEqual(["Designer"]);
    expect(titles({ arrangement: "remote", department: "Product" })).toEqual([]);
  });
});

describe("search engine data", () => {
  const company = { name: "Brightpath", slug: "brightpath", industry: null, country: "NG" };

  it("describes the role and its pay", () => {
    expect(jobPosting(company, job)).toMatchObject({
      employmentType: "FULL_TIME",
      datePosted: "2026-12-01",
      baseSalary: { currency: "NGN", value: { minValue: 600_000, maxValue: 900_000, unitText: "MONTH" } },
    });
    expect(jobPosting(company, designer).jobLocationType).toBe("TELECOMMUTE");
  });

  it("cannot be broken out of by job text", () => {
    const hostile = { ...job, title: "</script><script>alert(1)</script>" };
    const json = scriptJson(jobPosting(company, hostile));

    expect(json).not.toContain("<");
    expect(JSON.parse(json).title).toBe(hostile.title);
  });
});
