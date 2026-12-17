import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandingForm } from "@/components/organisation/branding-form";
import { FairReviewToggle } from "@/components/organisation/fair-review-toggle";
import { ReplyPromiseForm } from "@/components/organisation/reply-promise-form";
import { PlanCard } from "@/components/organisation/plan-card";
import { Card } from "@/components/ui/card";
import { fairReview } from "@/content/candidates";
import { getPlan, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  if (!current.permissions.includes("settings:manage")) redirect("/today");
  const plan = await getPlan(current.slug);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-semibold">Settings</h1>
        <p className="mt-2 text-muted">How {current.name} hires.</p>
      </div>
      {plan && <PlanCard plan={plan} />}
      <Card>
        <h2 className="mb-4 font-display text-xl font-semibold">Your careers page</h2>
        <BrandingForm
          key={current.slug}
          slug={current.slug}
          brandColour={current.brandColour}
          about={current.about}
          logo={current.logo}
        />
      </Card>
      <Card>
        <h2 className="mb-4 font-display text-xl font-semibold">Reply promise</h2>
        <ReplyPromiseForm key={current.slug} slug={current.slug} replyDays={current.replyDays} />
      </Card>
      <Card>
        <h2 className="mb-4 font-display text-xl font-semibold">{fairReview.title}</h2>
        <FairReviewToggle key={current.slug} slug={current.slug} on={current.fairReview} />
      </Card>
    </div>
  );
}
