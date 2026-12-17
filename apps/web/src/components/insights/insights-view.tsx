import Link from "next/link";
import { Card } from "@/components/ui/card";
import { insightsContent as copy } from "@/content/insights";
import { formatDays, formatShare } from "@/lib/insights-format";
import type { Insights } from "@/lib/session";

function Stat({ label, value, note }: { label: string; value: string | null; note?: string }) {
  return (
    <Card className="min-w-0">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold">{value ?? "—"}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </Card>
  );
}

function Funnel({ funnel }: { funnel: Insights["funnel"] }) {
  const total = funnel[0]?.count ?? 0;
  return (
    <Card>
      <h2 className="font-display text-xl font-semibold">{copy.funnel.title}</h2>
      <p className="mt-1 text-sm text-muted">{copy.funnel.text}</p>
      <ul className="mt-6 space-y-4">
        {funnel.map(({ step, count }) => (
          <li key={step} className="group">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold">{copy.funnel.steps[step]}</span>
              <span className="tabular-nums text-muted">
                <span className="font-semibold text-ink">{count}</span> · {formatShare(count, total)}
              </span>
            </div>
            <div aria-hidden className="mt-1.5 h-3 overflow-hidden rounded-r bg-mist">
              <div
                className="h-full rounded-r bg-plum transition-opacity group-hover:opacity-80"
                style={{ width: count ? `max(4px, ${(count / total) * 100}%)` : 0 }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Jobs({ jobs }: { jobs: Insights["jobs"] }) {
  const { columns } = copy.jobs;
  return (
    <Card>
      <h2 className="font-display text-xl font-semibold">{copy.jobs.title}</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-md text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="pb-2 font-semibold">{columns.job}</th>
              <th scope="col" className="pb-2 pl-4 text-right font-semibold">{columns.applications}</th>
              <th scope="col" className="pb-2 pl-4 text-right font-semibold">{columns.hired}</th>
              <th scope="col" className="pb-2 pl-4 text-right font-semibold">{columns.daysToHire}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-lilac border-t border-lilac">
            {jobs.map((job) => (
              <tr key={job.id}>
                <th scope="row" className="py-3 text-left font-semibold">
                  <Link href={`/jobs/${job.id}`} className="underline-offset-4 hover:underline">
                    {job.title}
                  </Link>
                </th>
                <td className="py-3 pl-4 text-right tabular-nums">{job.applications}</td>
                <td className="py-3 pl-4 text-right tabular-nums">{job.hired}</td>
                <td className="py-3 pl-4 text-right tabular-nums">{job.daysToHire === null ? "—" : formatDays(job.daysToHire)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export function InsightsView({ insights }: { insights: Insights }) {
  if (insights.applications === 0) {
    return (
      <Card className="py-12 text-center">
        <h2 className="font-display text-2xl font-semibold">{copy.empty.title}</h2>
        <p className="mx-auto mt-2 max-w-md text-muted">{copy.empty.text}</p>
      </Card>
    );
  }

  const { stats } = copy;
  const { accepted, declined } = insights.offers;
  const answered = accepted + declined;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label={stats.applications} value={String(insights.applications)} note={copy.note} />
        <Stat
          label={stats.daysToHire}
          value={insights.daysToHire === null ? null : formatDays(insights.daysToHire)}
          note={insights.daysToHire === null ? stats.noHires : stats.daysToHireNote}
        />
        <Stat
          label={stats.daysToFirstReply}
          value={insights.daysToFirstReply === null ? null : formatDays(insights.daysToFirstReply)}
          note={insights.replied ? stats.firstReplyNote(insights.replied, insights.applications) : stats.noReplies}
        />
        <Stat
          label={stats.offers}
          value={answered ? formatShare(accepted, answered) : null}
          note={answered ? stats.offersNote(accepted, answered) : stats.noOffers}
        />
      </div>
      <Funnel funnel={insights.funnel} />
      <Jobs jobs={insights.jobs} />
    </div>
  );
}
