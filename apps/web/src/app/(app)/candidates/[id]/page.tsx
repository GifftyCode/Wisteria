import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CandidateStage } from "@/components/candidates/candidate-stage";
import { DeleteApplication } from "@/components/candidates/delete-application";
import { EvidenceLens } from "@/components/candidates/evidence-lens";
import { Notes } from "@/components/candidates/notes";
import { Reply } from "@/components/candidates/reply";
import { CancelInterview } from "@/components/interviews/cancel-interview";
import { ScheduleForm } from "@/components/interviews/schedule-form";
import { OfferPanel } from "@/components/offers/offer-panel";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { fairReview, stageLabels } from "@/content/candidates";
import { suggestedTemplate } from "@/content/care";
import { tracker } from "@/content/tracker";
import { modes } from "@/content/interviews";
import { daysToAnswer } from "@/content/offers";
import { formatWhen } from "@/lib/interview-time";
import { daysFrom, formatMoment } from "@/lib/job-format";
import { replyDue } from "@/lib/reply";
import { getActivity, getApplication, getApplicationInterviews, getJob, getMembers, getOffer, getCvText, getEvidence, getCurrentUser, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Candidate" };

const outcomeLabels = { hired: "Hired", not_going_forward: "Not going forward", withdrawn: "Withdrawn" };

export default async function CandidatePage({ params }: { params: Promise<{ id: string }> }) {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  if (!current.permissions.includes("applications:read")) redirect("/today");
  const application = await getApplication(current.slug, (await params).id);
  if (!application) notFound();
  const canManage = current.permissions.includes("applications:manage");
  const [user, activity, cvText, evidence, interviews, members, offer, job] = await Promise.all([
    getCurrentUser(),
    getActivity(current.slug, application.id),
    application.hidden ? getCvText(current.slug, application.id) : null,
    getEvidence(current.slug, application.id),
    getApplicationInterviews(current.slug, application.id),
    canManage ? getMembers(current.slug) : [],
    canManage ? getOffer(current.slug, application.id) : null,
    canManage ? getJob(current.slug, application.jobId) : null,
  ]);
  if (!user) redirect("/login");
  const due = application.replyDueAt ? replyDue(application.replyDueAt, new Date(), current.timeZone) : null;

  const upcoming = interviews.find((item) => item.status === "scheduled" && new Date(item.startsAt) > new Date());
  const open = !["rejected", "withdrawn", "hired"].includes(application.stage);

  return (
    <div className="space-y-6">
      <Link href="/candidates" className="text-sm font-semibold text-plum hover:underline">
        ← All candidates
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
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
        {current.permissions.includes("applications:move") && (
          <CandidateStage key={application.stage} slug={current.slug} id={application.id} stage={application.stage} />
        )}
      </div>

      {application.hidden ? (
        <Card className="space-y-4">
          <p className="rounded-2xl bg-lilac px-4 py-3 text-sm font-medium">{fairReview.notice}</p>
          <h2 className="font-display text-xl font-semibold">Their CV</h2>
          {cvText ? (
            <div
              tabIndex={0}
              role="region"
              aria-label="CV text"
              className="max-h-[32rem] overflow-y-auto whitespace-pre-wrap rounded-2xl bg-mist px-4 py-3 text-sm leading-relaxed"
            >
              {cvText}
            </div>
          ) : (
            <p className="text-sm text-muted">{fairReview.unreadable}</p>
          )}
        </Card>
      ) : (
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
      )}

      {evidence && <EvidenceLens {...evidence} />}

      {application.coverLetter && (
        <Card>
          <h2 className="mb-3 font-display text-xl font-semibold">Their message</h2>
          <p className="whitespace-pre-line leading-relaxed">{application.coverLetter}</p>
        </Card>
      )}

      <Card className="space-y-4">
        <h2 className="font-display text-xl font-semibold">Interviews</h2>
        {interviews.length === 0 && <p className="text-sm text-muted">None arranged.</p>}
        <ul className="space-y-2">
          {interviews.map((item) => (
            <li key={item.id} className="rounded-2xl bg-mist px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/interviews/${item.id}`} className="text-sm font-semibold text-plum hover:underline">
                  {formatWhen(item.startsAt, current.timeZone)}
                </Link>
                {item.status === "cancelled" ? (
                  <Badge tone="blush">Cancelled</Badge>
                ) : (
                  <Badge>
                    {item.panel.filter((member) => member.sent).length} of {item.panel.length} scored
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-muted">
                {modes[item.mode]} with {item.panel.map((member) => member.name).join(", ")}
              </p>
              {canManage && item.status === "scheduled" && new Date(item.startsAt) > new Date() && (
                <div className="mt-2">
                  <CancelInterview path={`/organisations/${current.slug}/interviews/${item.id}/cancel`} />
                </div>
              )}
            </li>
          ))}
        </ul>
        {canManage &&
          open &&
          (application.hidden ? (
            <p className="text-sm text-muted">Shortlist them to arrange an interview.</p>
          ) : (
            <ScheduleForm
              path={`/organisations/${current.slug}/applications/${application.id}/interviews`}
              members={members}
              timeZone={current.timeZone}
            />
          ))}
      </Card>

      {offer && !application.hidden && (offer.offer || open) && (
        <Card className="space-y-4">
          <h2 className="font-display text-xl font-semibold">Offer</h2>
          <OfferPanel
            key={`${offer.offer?.id} ${offer.offer?.status}`}
            path={`/organisations/${current.slug}/applications/${application.id}/offer`}
            offer={offer.offer}
            stillWaiting={offer.stillWaiting}
            jobId={offer.jobId}
            name={application.name}
            canApprove={current.permissions.includes("offers:approve")}
            open={open}
            defaults={{
              currency: job?.currency ?? current.currency,
              salaryPeriod: job?.salaryPeriod ?? "month",
              expiresOn: daysFrom(new Date(), daysToAnswer, current.timeZone),
            }}
          />
        </Card>
      )}

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Keeping them informed</h2>
          {due && <Badge tone={due.tone}>{due.label}</Badge>}
        </div>
        <p className="text-sm text-muted">
          {application.lastContactedAt
            ? `Last replied on ${formatMoment(application.lastContactedAt)}.`
            : "Nobody on your team has replied yet."}
        </p>
        <p className="text-sm">
          Their tracker shows:{" "}
          <strong>
            {application.tracker.outcome
              ? outcomeLabels[application.tracker.outcome]
              : tracker.steps[application.tracker.step]}
          </strong>
          {application.tracker.url && (
            <>
              {" · "}
              <a href={application.tracker.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-plum hover:underline">
                Open it
              </a>
            </>
          )}
        </p>
        {activity.messages.length > 0 && (
          <ul className="space-y-2">
            {activity.messages.map((message) => (
              <li key={message.id} className="rounded-2xl bg-mist px-4 py-3">
                <details>
                  <summary className="cursor-pointer text-sm font-semibold">{message.subject}</summary>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{message.body}</p>
                </details>
                <p className="mt-1 text-xs text-muted">
                  {message.by ?? "Former member"} · {formatMoment(message.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
        {current.permissions.includes("applications:manage") && (
          <Reply
            key={`${application.stage} ${application.lastContactedAt} ${upcoming?.id}`}
            path={`/organisations/${current.slug}/applications/${application.id}`}
            to={application.hidden ? "this candidate" : application.email}
            lastContactedAt={application.lastContactedAt}
            suggested={suggestedTemplate(application.stage)}
            // While hidden, the server fills the name in as the message is sent.
            values={{ name: application.hidden ? "{name}" : application.name.split(" ")[0]!, job: application.jobTitle,
              company: current.name,
              when: upcoming ? formatWhen(upcoming.startsAt, current.timeZone) : "[date and time]",
              where: upcoming ? upcoming.location : "[address or video link]",
            }}
            emailVerified={user.emailVerified}
          />
        )}
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-xl font-semibold">Team notes</h2>
        <Notes
          path={`/organisations/${current.slug}/applications/${application.id}/notes`}
          notes={activity.notes}
          userId={user.id}
          canManage={current.permissions.includes("applications:manage")}
        />
      </Card>

      <Card>
        <h2 className="mb-3 font-display text-xl font-semibold">History</h2>
        <ol className="space-y-2 text-sm">
          <li>Applied · {formatMoment(application.createdAt)}</li>
          {activity.history.map((change) => (
            <li key={change.id}>
              {stageLabels[change.fromStage]} → <strong>{stageLabels[change.toStage]}</strong>
              <span className="text-muted">
                {" "}
                · {change.by ?? (["withdrawn", "hired"].includes(change.toStage) ? "The candidate" : "Former member")} · {formatMoment(change.createdAt)}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <Card>
        <h2 className="mb-2 font-display text-xl font-semibold">Consent</h2>
        <p className="text-sm">“{application.consentText}”</p>
        <p className="mt-2 text-sm text-muted">Agreed on {formatMoment(application.consentedAt)}</p>
      </Card>

      {current.permissions.includes("applications:manage") && <DeleteApplication slug={current.slug} id={application.id} />}
    </div>
  );
}
