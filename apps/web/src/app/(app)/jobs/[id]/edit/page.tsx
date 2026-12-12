import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { JobForm } from "@/components/jobs/job-form";
import { countryOptions } from "@/lib/countries";
import { getJob, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Edit job" };

export default async function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  if (!current.permissions.includes("jobs:manage")) redirect(`/jobs/${id}`);
  const job = await getJob(current.slug, id);
  if (!job) notFound();

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl font-semibold">Edit {job.title}</h1>
      <JobForm organisation={current} countries={countryOptions()} job={job} />
    </div>
  );
}
