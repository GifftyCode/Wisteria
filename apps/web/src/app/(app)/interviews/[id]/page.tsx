import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ScorecardForm } from "@/components/interviews/scorecard-form";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { modes, notCovered, recommendations, scores } from "@/content/interviews";
import { formatWhen } from "@/lib/interview-time";
import { getCurrentUser, getInterview, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Interview" };

export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  const interview = await getInterview(current.slug, (await params).id);
  if (!interview) notFound();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const path = `/organisations/${current.slug}/interviews/${interview.id}`;
  const sent = interview.scorecards.some((card) => card.userId === user.id);
  const isLink = /^https?:\/\//.test(interview.location);

  return (
    <div className="space-y-6">
      <Link
        href={interview.applicationId ? `/candidates/${interview.applicationId}` : "/today"}
        className="text-sm font-semibold text-plum hover:underline"
      >
        ← {interview.applicationId ? "Candidate" : "Today"}
      </Link>
      <div>
        {interview.status === "cancelled" && <Badge tone="blush">Cancelled</Badge>}
        <h1 className="mt-2 font-display text-4xl font-semibold">{interview.candidate}</h1>
        <p className="mt-1 text-muted">{interview.jobTitle}</p>
      </div>

      <Card className="space-y-4">
        <div>
          <p className="font-semibold">{formatWhen(interview.startsAt, current.timeZone)}</p>
          <p className="text-sm text-muted">
            {modes[interview.mode]} · {interview.durationMinutes} minutes
          </p>
          <p className="mt-1 text-sm">
            {isLink ? (
              <a href={interview.location} target="_blank" rel="noopener noreferrer" className="font-semibold text-plum hover:underline">
                {interview.location}
              </a>
            ) : (
              interview.location
            )}
          </p>
        </div>
        <p className="text-sm">
          <span className="text-muted">Panel: </span>
          {interview.panel.map((member) => `${member.name}${member.sent ? " (scored)" : ""}`).join(", ")}
        </p>
        {interview.cvAvailable && (interview.status === "scheduled" || interview.applicationId) && (
          <a href={`/api${path}/cv`} className={buttonClasses("primary")}>
            Download CV
          </a>
        )}
        {interview.coverLetter && (
          <details>
            <summary className="cursor-pointer text-sm font-semibold">Their message</summary>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{interview.coverLetter}</p>
          </details>
        )}
      </Card>

      {interview.onPanel && !sent && interview.status === "scheduled" && (
        <Card>
          <h2 className="mb-4 font-display text-xl font-semibold">Your scorecard</h2>
          <ScorecardForm path={`${path}/scorecard`} criteria={interview.criteria} />
        </Card>
      )}

      {!interview.locked && (
        <Card>
          <h2 className="mb-4 font-display text-xl font-semibold">Scorecards</h2>
          {interview.scorecards.length === 0 ? (
            <p className="text-sm text-muted">None sent yet.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {interview.scorecards.map((card) => (
                <section key={card.userId} className="rounded-2xl bg-mist p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="min-w-0 text-sm font-semibold">{card.name}</h3>
                    <Badge tone={recommendations[card.recommendation].tone} className="shrink-0">
                      {recommendations[card.recommendation].label}
                    </Badge>
                  </div>
                  <dl className="space-y-1 text-sm">
                    {card.ratings.map((rating) => (
                      <div key={rating.criterion} className="flex justify-between gap-3">
                        <dt className="min-w-0 text-muted">{rating.criterion}</dt>
                        <dd className="shrink-0 font-semibold">
                          {rating.score ? scores[rating.score - 1] : notCovered}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {card.notes && <p className="mt-3 whitespace-pre-line text-sm">{card.notes}</p>}
                </section>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
