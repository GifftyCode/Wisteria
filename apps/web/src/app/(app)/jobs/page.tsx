import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Blossom } from "@/components/marketing/blossom";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { employmentTypes, jobStatuses, workArrangements } from "@/content/jobs";
import { formatPlace } from "@/lib/job-format";
import { getJobs, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage() {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");

  const jobs = await getJobs(current.slug);
  const canManage = current.permissions.includes("jobs:manage");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold">Jobs</h1>
          <p className="mt-2 text-muted">
            Roles at {current.name}.{" "}
            <a href={`/careers/${current.slug}`} target="_blank" className="font-semibold text-plum underline underline-offset-4">
              View careers page
            </a>
          </p>
        </div>
        {canManage && (
          <Link href="/jobs/new" className={buttonClasses("primary")}>
            + New job
          </Link>
        )}
      </div>

      {jobs.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <Blossom className="size-14" />
          <h2 className="font-display text-2xl font-semibold">No jobs yet</h2>
          <p className="max-w-sm text-muted">
            {canManage ? "Open your first role. You can save it as a draft." : "Jobs your team opens will appear here."}
          </p>
        </Card>
      ) : (
        <ul className="space-y-4">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link href={`/jobs/${job.id}`} className="block rounded-card">
                <Card className="flex flex-wrap items-center justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5">
                  <div>
                    <h2 className="font-display text-xl font-semibold">{job.title}</h2>
                    <p className="text-sm text-muted">
                      {[job.department, formatPlace(job), workArrangements[job.workArrangement], employmentTypes[job.employmentType]]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <Badge tone={jobStatuses[job.status].tone}>{jobStatuses[job.status].label}</Badge>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
