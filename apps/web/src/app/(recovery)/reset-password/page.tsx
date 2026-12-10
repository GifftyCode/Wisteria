import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { authContent } from "@/content/auth";

export const metadata: Metadata = { title: authContent.reset.title };

export default function Page() {
  return <ResetPasswordForm />;
}
