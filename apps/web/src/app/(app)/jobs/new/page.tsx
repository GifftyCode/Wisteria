import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JobForm } from "@/components/jobs/job-form";
import { countryOptions } from "@/lib/countries";
import { getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "New job" };

export default async function NewJobPage() {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  if (!current.permissions.includes("jobs:manage")) redirect("/jobs");

  return (
    <div className="space-y-6">
      <h1 className="font-display text-4xl font-semibold">Open a new role</h1>
      <JobForm key={current.slug} organisation={current} countries={countryOptions()} />
    </div>
  );
}
