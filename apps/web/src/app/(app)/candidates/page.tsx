import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ApplicationList } from "@/components/candidates/application-list";
import { Blossom } from "@/components/marketing/blossom";
import { Card } from "@/components/ui/card";
import { getApplications, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Candidates" };

export default async function CandidatesPage() {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  if (!current.permissions.includes("applications:read")) redirect("/today");

  const applications = await getApplications(current.slug);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-semibold">Candidates</h1>
        <p className="mt-2 text-muted">Everyone who has applied to {current.name}, newest first.</p>
      </div>
      {applications.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <Blossom className="size-14" />
          <h2 className="font-display text-2xl font-semibold">No applications yet</h2>
          <p className="max-w-sm text-muted">Publish a job and share your careers page.</p>
        </Card>
      ) : (
        <Card>
          <ApplicationList applications={applications} timeZone={current.timeZone} />
        </Card>
      )}
    </div>
  );
}
