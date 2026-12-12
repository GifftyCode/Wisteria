import type { Metadata } from "next";
import { AcceptInvitation } from "@/components/team/accept-invitation";

export const metadata: Metadata = { title: "Your invitation" };

export default function InvitePage() {
  return <AcceptInvitation />;
}
