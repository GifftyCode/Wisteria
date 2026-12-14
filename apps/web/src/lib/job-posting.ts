import type { Company, PublicJob } from "./careers";

const employment = {
  full_time: "FULL_TIME",
  part_time: "PART_TIME",
  contract: "CONTRACTOR",
  internship: "INTERN",
  temporary: "TEMPORARY",
  freelance: "CONTRACTOR",
};

/** schema.org JobPosting data, which search engines use to list vacancies. */
export function jobPosting(company: Company, job: PublicJob, siteUrl?: string) {
  const description = [job.description, ...job.requirements.map((line) => `• ${line}`)].join("\n");
  const hasSalary = job.salaryMin !== null || job.salaryMax !== null;

  return {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description,
    datePosted: job.publishedAt?.slice(0, 10),
    validThrough: job.closesOn ?? undefined,
    employmentType: employment[job.employmentType],
    hiringOrganization: {
      "@type": "Organization",
      name: company.name,
      logo: company.logo && siteUrl ? `${siteUrl}/api${company.logo}` : undefined,
    },
    jobLocation: job.country
      ? {
          "@type": "Place",
          address: { "@type": "PostalAddress", addressLocality: job.city ?? undefined, addressCountry: job.country },
        }
      : undefined,
    jobLocationType: job.workArrangement === "remote" ? "TELECOMMUTE" : undefined,
    baseSalary: hasSalary
      ? {
          "@type": "MonetaryAmount",
          currency: job.currency,
          value: {
            "@type": "QuantitativeValue",
            minValue: job.salaryMin ?? undefined,
            maxValue: job.salaryMax ?? undefined,
            unitText: job.salaryPeriod === "month" ? "MONTH" : "YEAR",
          },
        }
      : undefined,
  };
}

/** JSON for a <script> tag. "<" is escaped so job text can never close the tag and run code. */
export const scriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
