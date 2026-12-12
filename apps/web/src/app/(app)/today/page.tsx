import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { ApplicationList } from "@/components/candidates/application-list";
import { Blossom } from "@/components/marketing/blossom";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getApplications, getCurrentUser, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  const applications = current.permissions.includes("applications:read") ? await getApplications(current.slug) : [];
  const waiting = applications.filter((application) => application.stage === "applied");

  return (
    <>
      <h1 className="text-balance font-display text-4xl font-semibold">Welcome, {user.name.split(" ")[0]}.</h1>
      <p className="mt-2 text-muted">
        {current.name} · signed in as {user.email}
      </p>
      {!user.emailVerified && <VerifyEmailBanner email={user.email} />}
      {waiting.length > 0 ? (
        <Card className="mt-10">
          <h2 className="font-display text-xl font-semibold">Waiting to hear from you ({waiting.length})</h2>
          <ApplicationList applications={waiting.slice(0, 5)} />
          {waiting.length > 5 && (
            <Link href="/candidates" className="mt-3 inline-block text-sm font-semibold text-plum hover:underline">
              See everyone →
            </Link>
          )}
        </Card>
      ) : (
        <Card className="mt-10 flex flex-col items-center gap-3 py-16 text-center">
          <Blossom className="size-14" />
          <h2 className="font-display text-2xl font-semibold">Nothing needs you yet</h2>
          <p className="max-w-sm text-muted">
            Your workspace is ready. Your daily list will grow as candidates apply.
          </p>
          {current.permissions.includes("jobs:manage") && (
            <Link href="/jobs/new" className={buttonClasses("primary", "mt-3")}>
              Open a role
            </Link>
          )}
        </Card>
      )}
    </>
  );
}
