import Link from "next/link";
import { Card } from "@/components/ui/card";
import { draftNotice, operator, reviewed, type LegalPage } from "@/content/legal";
import { legalLinks } from "@/content/site";
import { Logo } from "./logo";

export function LegalDocument({ page }: { page: LegalPage }) {
  return (
    <div className="mx-auto max-w-3xl px-6 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-4 py-6">
        <Link href="/" className="rounded-full">
          <Logo />
        </Link>
        <nav aria-label="Legal" className="flex gap-5">
          {legalLinks.map((link) => (
            <Link key={link.href} href={link.href} className="text-sm font-semibold text-plum hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="pt-6">
        {!reviewed && <p className="mb-6 rounded-2xl bg-honey px-4 py-3 text-sm font-medium">{draftNotice}</p>}
        <h1 className="font-display text-4xl font-semibold">{page.title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated {operator.updated}</p>
        <p className="mt-4 leading-relaxed">{page.intro}</p>
        <Card className="mt-8 space-y-8">
          {page.sections.map((section) => (
            <section key={section.title} className="space-y-3">
              <h2 className="font-display text-xl font-semibold">{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </Card>
      </main>
    </div>
  );
}
