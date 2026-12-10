import type { Metadata } from "next";
import { VerifyEmailPanel } from "@/components/auth/verify-email-panel";
import { authContent } from "@/content/auth";

export const metadata: Metadata = { title: authContent.verify.title };

export default function Page() {
  return <VerifyEmailPanel />;
}
