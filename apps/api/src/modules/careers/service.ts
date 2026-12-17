import { and, desc, eq, gte, isNull, or, sql } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { jobs, organisations } from "../../db/schema.js";
import { HttpError } from "../../http/errors.js";
import { todayIn } from "../../http/formats.js";
import { brandingOf } from "../branding/service.js";
import { trialOver } from "../plans/service.js";
import { consentText } from "../applications/consent.js";

// Everything here is public. Columns are listed one by one so new private fields never leak by default.
const publicJobColumns = {
  id: jobs.id,
  title: jobs.title,
  department: jobs.department,
  employmentType: jobs.employmentType,
  workArrangement: jobs.workArrangement,
  experienceLevel: jobs.experienceLevel,
  country: jobs.country,
  city: jobs.city,
  salaryMin: jobs.salaryMin,
  salaryMax: jobs.salaryMax,
  currency: jobs.currency,
  salaryPeriod: jobs.salaryPeriod,
  description: jobs.description,
  requirements: jobs.requirements,
  positions: jobs.positions,
  closesOn: jobs.closesOn,
  publishedAt: jobs.publishedAt,
};

async function findCompany(db: Db, slug: string) {
  const [company] = await db.select().from(organisations).where(eq(organisations.slug, slug));
  if (!company) throw new HttpError(404, "Not found");
  return company;
}

/** Published, not past its closing date where the company is, and not behind an ended trial. */
const openJobs = (company: Awaited<ReturnType<typeof findCompany>>) =>
  and(
    trialOver(company) ? sql`false` : undefined,
    eq(jobs.organisationId, company.id),
    eq(jobs.status, "published"),
    or(isNull(jobs.closesOn), gte(jobs.closesOn, todayIn(company.timeZone))),
  );

const publicCompany = (company: Awaited<ReturnType<typeof findCompany>>) => ({
  name: company.name,
  slug: company.slug,
  industry: company.industry,
  country: company.country,
  replyDays: company.replyDays,
  about: company.about,
  ...brandingOf(company),
});

export async function careersPage(db: Db, slug: string) {
  const company = await findCompany(db, slug);
  const open = await db.select(publicJobColumns).from(jobs).where(openJobs(company)).orderBy(desc(jobs.publishedAt));
  return { company: publicCompany(company), jobs: open };
}

/** An open role, with the company it belongs to. Anything else is "not found". */
export async function findOpenJob(db: Db, slug: string, jobId: string) {
  const company = await findCompany(db, slug);
  const [job] = await db
    .select(publicJobColumns)
    .from(jobs)
    .where(and(openJobs(company), eq(jobs.id, jobId)));
  if (!job) throw new HttpError(404, "Not found");
  return { company, job };
}

export async function careersJob(db: Db, slug: string, jobId: string) {
  const { company, job } = await findOpenJob(db, slug, jobId);
  return { company: publicCompany(company), job, consentText: consentText(company.name) };
}
