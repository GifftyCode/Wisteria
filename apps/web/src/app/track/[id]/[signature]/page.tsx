import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CareersShell } from "@/components/careers/careers-shell";
import { OfferResponse } from "@/components/careers/offer-response";
import { WithdrawApplication } from "@/components/careers/withdraw-application";
import { Card } from "@/components/ui/card";
import { Journey } from "@/components/ui/journey";
import { tracker } from "@/content/tracker";
import { formatDate, formatSalary } from "@/lib/job-format";
import { getTracked, journeyStates } from "@/lib/tracker";

// The address is private, so keep it out of search engines and other sites' logs.
export const metadata: Metadata = {
  title: tracker.title,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function TrackerPage({ params }: { params: Promise<{ id: string; signature: string }> }) {
  const { id, signature } = await params;
  const found = await getTracked(id, signature);
  if (!found) notFound();
  const { company, jobTitle, outcome, replyDueAt, timeZone, offer } = found;
  const offerOpen = offer?.status === "sent";

  const day = (value: string) =>
    new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone }).format(new Date(value));
  const late = replyDueAt !== null && new Date(replyDueAt) < new Date();
  const items = journeyStates(offerOpen ? "decision" : found.step, outcome).map(({ name, state }) => ({
    step: tracker.steps[name],
    detail: name === "received" ? tracker.applied(day(found.appliedAt)) : undefined,
    state,
  }));
  const news = outcome
    ? tracker.outcomes[outcome]
    : { title: null, text: replyDueAt ? (late ? tracker.replyLate : tracker.replyBy)(day(replyDueAt)) : tracker.open };

  return (
    <CareersShell company={company}>
      <p className="text-sm text-muted">{tracker.title}</p>
      <h1 className="mt-1 text-balance font-display text-4xl font-semibold">{jobTitle}</h1>
      <div className="mt-8 space-y-6">
        {offer && offerOpen ? (
          <Card className="space-y-5 border border-plum/30">
            <h2 className="font-display text-2xl font-semibold">{tracker.offer.title}</h2>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-muted">{tracker.offer.pay}</dt>
                <dd className="font-semibold">
                  {formatSalary({ ...offer, salaryMin: offer.salary, salaryMax: offer.salary })}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">{tracker.offer.start}</dt>
                <dd className="font-semibold">{offer.startDate ? formatDate(offer.startDate) : tracker.offer.toAgree}</dd>
              </div>
              {offer.terms && (
                <div className="sm:col-span-2">
                  <dt className="text-sm text-muted">{tracker.offer.also}</dt>
                  <dd className="whitespace-pre-line">{offer.terms}</dd>
                </div>
              )}
            </dl>
            <p className="text-sm font-medium">{tracker.offer.answerBy(formatDate(offer.expiresOn))}</p>
            <OfferResponse path={`/track/${id}/${signature}/offer`} />
          </Card>
        ) : (
          <div className="rounded-card bg-lilac px-6 py-5">
            {news.title && <h2 className="font-display text-xl font-semibold">{news.title}</h2>}
            <p className="font-medium">
              {offer && offer.status !== "sent" ? tracker.offer.ended[offer.status] : news.text}
            </p>
          </div>
        )}
        <Card>
          <Journey items={items} className="p-0!" />
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/careers/${company.slug}`} className="text-sm font-semibold text-plum hover:underline">
            {tracker.otherRoles} →
          </Link>
          {!outcome && !offerOpen && <WithdrawApplication path={`/track/${id}/${signature}/withdraw`} />}
        </div>
      </div>
    </CareersShell>
  );
}
