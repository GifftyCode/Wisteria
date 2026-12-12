import { describe, expect, it } from "vitest";
import { formatDate, formatPlace, formatSalary } from "../src/lib/job-format";

const salary = { salaryMin: 600_000, salaryMax: 900_000, currency: "NGN", salaryPeriod: "month" as const };

describe("job formatting", () => {
  it("shows naira and dollar ranges", () => {
    expect(formatSalary(salary)).toBe("₦600,000 to ₦900,000 a month");
    expect(formatSalary({ ...salary, salaryMin: 50_000, salaryMax: 70_000, currency: "USD", salaryPeriod: "year" })).toBe(
      "$50,000 to $70,000 a year",
    );
  });

  it("copes with one end or no salary", () => {
    expect(formatSalary({ ...salary, salaryMin: null })).toBe("Up to ₦900,000 a month");
    expect(formatSalary({ ...salary, salaryMax: null })).toBe("From ₦600,000 a month");
    expect(formatSalary({ ...salary, salaryMin: null, salaryMax: null })).toBe("Salary not stated");
  });

  it("keeps a closing date on the same day everywhere", () => {
    expect(formatDate("2026-12-31")).toBe("31 December 2026");
  });

  it("names the place", () => {
    expect(formatPlace({ city: "Lagos", country: "NG" })).toBe("Lagos, Nigeria");
    expect(formatPlace({ city: null, country: null })).toBe("");
  });
});
