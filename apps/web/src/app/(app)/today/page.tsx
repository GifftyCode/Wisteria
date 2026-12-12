import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { Blossom } from "@/components/marketing/blossom";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getCurrentUser, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");

  return (
    <>
      <h1 className="text-balance font-display text-4xl font-semibold">Welcome, {user.name.split(" ")[0]}.</h1>
      <p className="mt-2 text-muted">
        {current.name} · signed in as {user.email}
      </p>
      {!user.emailVerified && <VerifyEmailBanner email={user.email} />}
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
    </>
  );
}
