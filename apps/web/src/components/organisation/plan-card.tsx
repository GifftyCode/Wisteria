import Link from "next/link";
import { Card } from "@/components/ui/card";
import { planContent as copy } from "@/content/plan";
import type { PlanUsage } from "@/lib/session";

function Meter({ label, used, limit, note }: { label: string; used: number; limit: number | null; note?: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold">{label}</span>
        <span className="text-muted">{limit === null ? `${used}, ${copy.unlimited}` : `${used} of ${limit}`}</span>
      </div>
      {limit !== null && (
        <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-lilac">
          <div className="h-full rounded-full bg-plum" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
        </div>
      )}
      {note && <p className="mt-1.5 text-xs text-muted">{note}</p>}
    </div>
  );
}

export function PlanCard({ plan }: { plan: PlanUsage }) {
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-semibold">{copy.title}</h2>
        <span className="rounded-full bg-lilac px-3 py-1 text-sm font-semibold">{plan.name}</span>
      </div>
      {plan.trial && (
        <p className="mt-3 text-sm text-muted">{plan.trial.over ? copy.trialOver : copy.daysLeft(plan.trial.daysLeft)}</p>
      )}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Meter label={copy.jobs} {...plan.jobs} />
        <Meter label={copy.members} {...plan.members} note={plan.members.invited ? copy.invited(plan.members.invited) : undefined} />
      </div>
      <Link href="/#pricing" className="mt-5 inline-block text-sm font-semibold text-plum underline underline-offset-4">
        {copy.compare}
      </Link>
    </Card>
  );
}
