import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { authContent } from "@/content/auth";

export const metadata: Metadata = { title: authContent.forgot.title };

export default function Page() {
  return <ForgotPasswordForm />;
}
