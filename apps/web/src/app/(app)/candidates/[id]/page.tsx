import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DeleteApplication } from "@/components/candidates/delete-application";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { stageLabels } from "@/content/candidates";
import { formatMoment } from "@/lib/job-format";
import { getApplication, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Candidate" };

export default async function CandidatePage({ params }: { params: Promise<{ id: string }> }) {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  if (!current.permissions.includes("applications:read")) redirect("/today");
  const application = await getApplication(current.slug, (await params).id);
  if (!application) notFound();

  return (
    <div className="space-y-6">
      <Link href="/candidates" className="text-sm font-semibold text-plum hover:underline">
        ← All candidates
      </Link>
      <div>
        <Badge>{stageLabels[application.stage]}</Badge>
        <h1 className="mt-3 font-display text-4xl font-semibold">{application.name}</h1>
        <p className="mt-1 text-muted">
          Applied for{" "}
          <Link href={`/jobs/${application.jobId}`} className="font-semibold text-plum hover:underline">
            {application.jobTitle}
          </Link>{" "}
          on {formatMoment(application.createdAt)}
        </p>
      </div>

      <Card>
        <dl className="grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-muted">Email</dt>
            <dd>
              <a href={`mailto:${application.email}`} className="font-semibold text-plum hover:underline">
                {application.email}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Phone</dt>
            <dd className="font-semibold">{application.phone ?? "Not given"}</dd>
          </div>
          {application.link && (
            <div className="sm:col-span-2">
              <dt className="text-sm text-muted">Link</dt>
              <dd>
                <a href={application.link} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-plum hover:underline">
                  {application.link}
                </a>
              </dd>
            </div>
          )}
        </dl>
        <a href={`/api/organisations/${current.slug}/applications/${application.id}/cv`} className={buttonClasses("primary", "mt-6")}>
          Download CV
        </a>
        <p className="mt-2 text-sm text-muted">
          {application.cvName} · {Math.max(1, Math.round(application.cvSize / 1024))} KB. Files are not virus scanned yet.
        </p>
      </Card>

      {application.coverLetter && (
        <Card>
          <h2 className="mb-3 font-display text-xl font-semibold">Their message</h2>
          <p className="whitespace-pre-line leading-relaxed">{application.coverLetter}</p>
        </Card>
      )}

      <Card>
        <h2 className="mb-2 font-display text-xl font-semibold">Consent</h2>
        <p className="text-sm">“{application.consentText}”</p>
        <p className="mt-2 text-sm text-muted">Agreed on {formatMoment(application.consentedAt)}</p>
      </Card>

      {current.permissions.includes("applications:manage") && <DeleteApplication slug={current.slug} id={application.id} />}
    </div>
  );
}
