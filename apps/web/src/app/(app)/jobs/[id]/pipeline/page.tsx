import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PipelineBoard } from "@/components/candidates/pipeline-board";
import { waitingSince } from "@/lib/job-format";
import { getApplications, getJob, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Pipeline" };

export default async function PipelinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  if (!current.permissions.includes("applications:read")) redirect(`/jobs/${id}`);
  const job = await getJob(current.slug, id);
  if (!job) notFound();

  const applications = await getApplications(current.slug, { jobId: job.id });
  const now = new Date();
  const cards = applications.map((application) => ({
    id: application.id,
    name: application.name,
    stage: application.stage,
    waiting: waitingSince(application.stageChangedAt, now),
  }));

  return (
    <div className="space-y-6">
      <Link href={`/jobs/${job.id}`} className="text-sm font-semibold text-plum hover:underline">
        ← {job.title}
      </Link>
      <div>
        <h1 className="font-display text-4xl font-semibold">Pipeline</h1>
        <p className="mt-2 text-muted">
          {current.permissions.includes("applications:move")
            ? "Drag a card, or use its menu. Moving someone does not email them."
            : "Where each candidate stands."}
        </p>
        {applications.length === 200 && <p className="mt-2 text-sm">Showing the newest 200 applications.</p>}
      </div>
      <PipelineBoard slug={current.slug} cards={cards} canMove={current.permissions.includes("applications:move")} />
    </div>
  );
}
