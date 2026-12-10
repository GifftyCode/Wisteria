import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { VerifyEmailBanner } from "@/components/auth/verify-email-banner";
import { Blossom } from "@/components/marketing/blossom";
import { Logo } from "@/components/marketing/logo";
import { Card } from "@/components/ui/card";
import { getCurrentUser, getOrganisations } from "@/lib/session";

export const metadata: Metadata = { title: "Today" };

export default async function TodayPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const [organisation] = await getOrganisations();
  if (!organisation) redirect("/onboarding");

  return (
    <div className="mx-auto max-w-4xl px-6">
      <header className="flex items-center justify-between py-6">
        <Logo />
        <SignOutButton />
      </header>
      <main className="py-10">
        <h1 className="text-balance font-display text-4xl font-semibold">Welcome, {user.name.split(" ")[0]}.</h1>
        <p className="mt-2 text-muted">
          {organisation.name} · signed in as {user.email}
        </p>
        {!user.emailVerified && <VerifyEmailBanner email={user.email} />}
        <Card className="mt-10 flex flex-col items-center gap-3 py-16 text-center">
          <Blossom className="size-14" />
          <h2 className="font-display text-2xl font-semibold">Nothing needs you yet</h2>
          <p className="max-w-sm text-muted">Your workspace is ready. Your daily list will appear here once you post a job.</p>
        </Card>
      </main>
    </div>
  );
}
