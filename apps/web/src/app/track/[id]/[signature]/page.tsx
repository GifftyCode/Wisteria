import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CareersShell } from "@/components/careers/careers-shell";
import { WithdrawApplication } from "@/components/careers/withdraw-application";
import { Card } from "@/components/ui/card";
import { Journey } from "@/components/ui/journey";
import { tracker } from "@/content/tracker";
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
  const { company, jobTitle, outcome, replyDueAt, timeZone } = found;

  const day = (value: string) =>
    new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone }).format(new Date(value));
  const late = replyDueAt !== null && new Date(replyDueAt) < new Date();
  const items = journeyStates(found.step, outcome).map(({ name, state }) => ({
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
        <div className="rounded-card bg-lilac px-6 py-5">
          {news.title && <h2 className="font-display text-xl font-semibold">{news.title}</h2>}
          <p className="font-medium">{news.text}</p>
        </div>
        <Card>
          <Journey items={items} className="p-0!" />
        </Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/careers/${company.slug}`} className="text-sm font-semibold text-plum hover:underline">
            {tracker.otherRoles} →
          </Link>
          {!outcome && <WithdrawApplication path={`/track/${id}/${signature}/withdraw`} />}
        </div>
      </div>
    </CareersShell>
  );
}
