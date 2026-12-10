import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { authContent } from "@/content/auth";
import { getCurrentUser } from "@/lib/session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  // If the API is down the form should still appear and explain the problem itself.
  const user = await getCurrentUser().catch(() => null);
  if (user) redirect(authContent.home);

  return <AuthShell>{children}</AuthShell>;
}
