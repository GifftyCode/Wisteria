import type { Metadata } from "next";
import { LegalDocument } from "@/components/marketing/legal-document";
import { privacy } from "@/content/legal";

export const metadata: Metadata = { title: privacy.title };

export default function Page() {
  return <LegalDocument page={privacy} />;
}
