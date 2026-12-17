import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { InsightsView } from "@/components/insights/insights-view";
import { buttonClasses } from "@/components/ui/button";
import { insightsContent as copy } from "@/content/insights";
import { getInsights, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: copy.title };

export default async function InsightsPage({ searchParams }: { searchParams: Promise<{ period?: string | string[] }> }) {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  if (!current.permissions.includes("applications:read")) redirect("/today");

  const asked = (await searchParams).period;
  const period = copy.periods.find(({ value }) => value === asked)?.value ?? copy.defaultPeriod;
  const insights = await getInsights(current.slug, period);
  if (!insights) redirect("/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-semibold">{copy.title}</h1>
        <p className="mt-2 text-muted">{copy.subtitle(current.name)}</p>
      </div>
      <nav aria-label="Period" className="flex flex-wrap gap-1">
        {copy.periods.map(({ value, label }) => (
          <Link
            key={value}
            href={`/insights?period=${value}`}
            aria-current={value === period ? "page" : undefined}
            className={buttonClasses("ghost", "aria-[current=page]:bg-lilac aria-[current=page]:text-ink")}
          >
            {label}
          </Link>
        ))}
      </nav>
      <InsightsView insights={insights} />
    </div>
  );
}
