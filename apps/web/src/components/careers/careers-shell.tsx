import Link from "next/link";
import { Blossom } from "@/components/marketing/blossom";
import { brand } from "@/lib/brand";
import { brandStyle } from "@/lib/brand-style";
import type { Company } from "@/lib/careers";

/** The company's name leads; the product only signs the footer. */
export function CareersShell({ company, children }: { company: Pick<Company, "name" | "slug" | "brandColour" | "logo">; children: React.ReactNode }) {
  return (
    <div style={brandStyle(company.brandColour)} className="relative isolate flex min-h-screen flex-col">
      <div className="absolute inset-x-0 top-0 -z-10 h-80 bg-linear-to-b from-lilac to-transparent" />
      <header className="mx-auto w-full max-w-4xl px-6 py-6">
        <Link href={`/careers/${company.slug}`} className="inline-block rounded-full font-display text-2xl font-semibold">
          {company.logo ? (
            // Served by our own API at any size, so the image optimiser adds nothing.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api${company.logo}`} alt={company.name} className="h-12 w-auto max-w-56 object-contain" />
          ) : (
            company.name
          )}
        </Link>
      </header>
      <main className="mx-auto w-full max-w-4xl grow px-6 pb-20 pt-6">{children}</main>
      <footer className="pb-8">
        <Link href="/privacy" className="mx-auto mb-3 block w-fit text-xs text-muted hover:text-plum">
          Privacy
        </Link>
        <Link href="/" className="mx-auto flex w-fit items-center gap-2 text-xs text-muted hover:text-plum">
          <Blossom className="size-4" />
          Hiring with {brand.name}
        </Link>
      </footer>
    </div>
  );
}
