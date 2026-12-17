import Link from "next/link";
import { redirect } from "next/navigation";
import { AppNav, WorkspaceSwitcher } from "@/components/app/app-nav";
import { TrialNotice } from "@/components/app/trial-notice";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { Logo } from "@/components/marketing/logo";
import { getCurrentUser, getWorkspace } from "@/lib/session";

/** The frame for signed-in screens. Pages still check access themselves. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await getCurrentUser())) redirect("/login");
  const { organisations, current } = await getWorkspace();
  if (!current) redirect("/onboarding");

  return (
    <div className="mx-auto max-w-4xl px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 py-6">
        <div className="flex items-center gap-4">
          <Link href="/today" className="rounded-full">
            <Logo />
          </Link>
          <WorkspaceSwitcher current={current.slug} options={organisations} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AppNav
            hidden={[
              ...(current.permissions.includes("applications:read") ? [] : ["/candidates", "/insights"]),
              ...(current.permissions.includes("settings:manage") ? [] : ["/settings"]),
            ]}
          />
          <SignOutButton />
        </div>
      </header>
      <TrialNotice trial={current.trial} />
      <main className="py-8">{children}</main>
    </div>
  );
}
