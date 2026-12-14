import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { ApplicationList } from "@/components/candidates/application-list";
import { Blossom } from "@/components/marketing/blossom";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { lookAheadDays } from "@/content/care";
import { replyDue } from "@/lib/reply";
import { getApplications, getCurrentUser, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Today" };

const SeeEveryone = () => (
  <Link href="/candidates" className="mt-3 inline-block text-sm font-semibold text-plum hover:underline">
    See everyone →
  </Link>
);

export default async function TodayPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");
  const [applications, owed] = current.permissions.includes("applications:read")
    ? await Promise.all([getApplications(current.slug), getApplications(current.slug, { awaitingReply: true })])
    : [[], []];
  const now = new Date();
  const daysLeft = (dueAt: string) => replyDue(dueAt, now, current.timeZone).left;
  const due = owed.filter((application) => daysLeft(application.replyDueAt!) <= lookAheadDays);
  const fresh = applications.filter(
    (application) => application.stage === "applied" && !due.some((item) => item.id === application.id),
  );
  const next = owed[0]?.replyDueAt;

  return (
    <>
      <h1 className="text-balance font-display text-4xl font-semibold">Welcome, {user.name.split(" ")[0]}.</h1>
      <p className="mt-2 text-muted">
        {current.name} · signed in as {user.email}
      </p>
      {!user.emailVerified && <VerifyEmailBanner email={user.email} />}
      {due.length > 0 && (
        <Card className="mt-10">
          <h2 className="font-display text-xl font-semibold">Waiting to hear from you ({due.length})</h2>
          <ApplicationList applications={due.slice(0, 8)} timeZone={current.timeZone} showDue />
          {due.length > 8 && <SeeEveryone />}
        </Card>
      )}
      {fresh.length > 0 && (
        <Card className={due.length > 0 ? "mt-6" : "mt-10"}>
          <h2 className="font-display text-xl font-semibold">New to review ({fresh.length})</h2>
          <ApplicationList applications={fresh.slice(0, 5)} timeZone={current.timeZone} />
          {fresh.length > 5 && <SeeEveryone />}
        </Card>
      )}
      {due.length === 0 && fresh.length === 0 && (
        <Card className="mt-10 flex flex-col items-center gap-3 py-16 text-center">
          <Blossom className="size-14" />
          <h2 className="font-display text-2xl font-semibold">
            {applications.length === 0 ? "Nothing needs you yet" : "Nobody is waiting on you"}
          </h2>
          <p className="max-w-sm text-muted">
            {next
              ? `${replyDue(next, now, current.timeZone).label}.`
              : applications.length === 0
                ? "Your workspace is ready. Your daily list will grow as candidates apply."
                : "You are all caught up."}
          </p>
          {applications.length === 0 && current.permissions.includes("jobs:manage") && (
            <Link href="/jobs/new" className={buttonClasses("primary", "mt-3")}>
              Open a role
            </Link>
          )}
        </Card>
      )}
    </>
  );
}
