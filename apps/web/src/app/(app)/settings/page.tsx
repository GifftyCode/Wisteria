import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ReplyPromiseForm } from "@/components/organisation/reply-promise-form";
import { Card } from "@/components/ui/card";
import { getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  if (!current.permissions.includes("settings:manage")) redirect("/today");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-semibold">Settings</h1>
        <p className="mt-2 text-muted">How {current.name} hires.</p>
      </div>
      <Card>
        <h2 className="mb-4 font-display text-xl font-semibold">Reply promise</h2>
        <ReplyPromiseForm key={current.slug} slug={current.slug} replyDays={current.replyDays} />
      </Card>
    </div>
  );
}
