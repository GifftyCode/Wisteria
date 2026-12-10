import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { authContent } from "@/content/auth";

export const metadata: Metadata = { title: authContent.login.action };

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
