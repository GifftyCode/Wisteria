import type { Metadata } from "next";
import { LegalDocument } from "@/components/marketing/legal-document";
import { terms } from "@/content/legal";

export const metadata: Metadata = { title: terms.title };

export default function Page() {
  return <LegalDocument page={terms} />;
}
