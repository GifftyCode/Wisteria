import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { authContent } from "@/content/auth";

export const metadata: Metadata = { title: authContent.signup.title };

export default function SignUpPage() {
  return <AuthForm mode="signup" />;
}
