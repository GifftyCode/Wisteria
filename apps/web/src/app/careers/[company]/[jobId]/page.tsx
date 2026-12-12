import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CareersShell } from "@/components/careers/careers-shell";
import { ShareLinks } from "@/components/careers/share-links";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { careers } from "@/content/careers";
import { employmentTypes, experienceLevels, workArrangements } from "@/content/jobs";
import { getCareersJob } from "@/lib/careers";
import { formatDate, formatPlace, formatSalary } from "@/lib/job-format";
import { jobPosting, scriptJson } from "@/lib/job-posting";
import { siteUrl } from "@/lib/site-url";

type Props = { params: Promise<{ company: string; jobId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { company, jobId } = await params;
  const found = await getCareersJob(company, jobId);
  if (!found) return { title: "Not found" };

  const title = `${found.job.title} at ${found.company.name}`;
  const description = found.job.description.replace(/\s+/g, " ").slice(0, 160);
  const url = `${siteUrl}/careers/${found.company.slug}/${found.job.id}`;
  return { title: { absolute: title }, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function PublicJobPage({ params }: Props) {
  const { company: slug, jobId } = await params;
  const found = await getCareersJob(slug, jobId);
  if (!found) notFound();
  const { company, job } = found;

  const facts = [
    ["Pay", formatSalary(job)],
    ["Location", [formatPlace(job), workArrangements[job.workArrangement]].filter(Boolean).join(" · ")],
    ["Type", `${employmentTypes[job.employmentType]} · ${experienceLevels[job.experienceLevel]}`],
    ["Apply by", job.closesOn ? formatDate(job.closesOn) : "Open until filled"],
  ];

  return (
    <CareersShell company={company}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: scriptJson(jobPosting(company, job)) }} />
      <Link href={`/careers/${company.slug}`} className="text-sm font-semibold text-plum hover:underline">
        ← All roles
      </Link>
      <h1 className="mt-3 text-balance font-display text-4xl font-semibold">{job.title}</h1>
      {job.department && <p className="mt-1 text-muted">{job.department}</p>}

      <div className="mt-8 space-y-6">
        <Card>
          <dl className="grid gap-5 sm:grid-cols-2">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-xl font-semibold">About the role</h2>
          <p className="whitespace-pre-line leading-relaxed">{job.description}</p>
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-xl font-semibold">What you will bring</h2>
          <ul className="space-y-2">
            {job.requirements.map((requirement) => (
              <li key={requirement} className="rounded-2xl bg-mist px-4 py-3 text-sm font-medium">
                {requirement}
              </li>
            ))}
          </ul>
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Button disabled>{careers.applyLabel}</Button>
            <p className="mt-2 text-sm text-muted">{careers.applyNote}</p>
          </div>
          <ShareLinks url={`${siteUrl}/careers/${company.slug}/${job.id}`} title={`${job.title} at ${company.name}`} />
        </div>
      </div>
    </CareersShell>
  );
}
