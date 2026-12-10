import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { CreateOrganisationForm } from "@/components/organisation/create-organisation-form";
import { authContent } from "@/content/auth";
import { onboarding } from "@/content/onboarding";
import { countryOptions } from "@/lib/countries";
import { getCurrentUser, getOrganisations } from "@/lib/session";

export const metadata: Metadata = { title: onboarding.title };

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if ((await getOrganisations()).length > 0) redirect(authContent.home);

  return (
    <AuthShell>
      <h1 className="font-display text-4xl font-semibold">{onboarding.title}</h1>
      <p className="mt-2 text-muted">{onboarding.subtitle}</p>
      <CreateOrganisationForm countries={countryOptions()} />
      <div className="mt-8 flex flex-col items-center gap-3 text-sm text-muted">
        Signed in as {user.email}
        <SignOutButton />
      </div>
    </AuthShell>
  );
}
