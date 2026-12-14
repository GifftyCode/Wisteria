import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApplicationList } from "@/components/candidates/application-list";
import { JobActions } from "@/components/jobs/job-actions";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { employmentTypes, experienceLevels, jobStatuses, workArrangements } from "@/content/jobs";
import { formatDate, formatPlace, formatSalary } from "@/lib/job-format";
import { getApplications, getJob, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Job" };

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  const job = await getJob(current.slug, (await params).id);
  if (!job) notFound();
  const applications = current.permissions.includes("applications:read")
    ? await getApplications(current.slug, { jobId: job.id })
    : null;

  const facts = [
    ["Pay", formatSalary(job)],
    ["Location", [formatPlace(job), workArrangements[job.workArrangement]].filter(Boolean).join(" · ")],
    ["Type", `${employmentTypes[job.employmentType]} · ${experienceLevels[job.experienceLevel]}`],
    ["Positions", String(job.positions)],
    ["Closes", job.closesOn ? formatDate(job.closesOn) : "No closing date"],
  ];

  return (
    <div className="space-y-6">
      <Link href="/jobs" className="text-sm font-semibold text-plum hover:underline">
        ← All jobs
      </Link>
      <div>
        <Badge tone={jobStatuses[job.status].tone}>{jobStatuses[job.status].label}</Badge>
        <h1 className="mt-3 text-balance font-display text-4xl font-semibold">{job.title}</h1>
        {job.department && <p className="mt-1 text-muted">{job.department}</p>}
        {job.status === "published" && (
          <a
            href={`/careers/${current.slug}/${job.id}`}
            target="_blank"
            className="mt-2 inline-block text-sm font-semibold text-plum underline underline-offset-4"
          >
            View public page
          </a>
        )}
      </div>

      {current.permissions.includes("jobs:manage") && <JobActions key={job.status} slug={current.slug} job={job} />}

      {applications && (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold">Applications ({applications.length})</h2>
            {applications.length > 0 && (
              <Link href={`/jobs/${job.id}/pipeline`} className={buttonClasses("secondary", "px-5 py-2")}>
                Open pipeline board
              </Link>
            )}
          </div>
          {applications.length === 0 ? (
            <p className="mt-2 text-sm text-muted">None yet.</p>
          ) : (
            <ApplicationList applications={applications} timeZone={current.timeZone} showJob={false} />
          )}
        </Card>
      )}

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
        <p className="whitespace-pre-line leading-relaxed">{job.description || "No description yet."}</p>
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-xl font-semibold">Requirements</h2>
        {job.requirements.length === 0 ? (
          <p>None listed yet.</p>
        ) : (
          <ul className="space-y-2">
            {job.requirements.map((requirement) => (
              <li key={requirement} className="rounded-2xl bg-mist px-4 py-3 text-sm font-medium">
                {requirement}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
