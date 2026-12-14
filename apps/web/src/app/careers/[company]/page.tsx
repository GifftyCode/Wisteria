import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CareersShell } from "@/components/careers/careers-shell";
import { JobBoard } from "@/components/careers/job-board";
import { careers } from "@/content/careers";
import { getCareersPage } from "@/lib/careers";
import { siteUrl } from "@/lib/site-url";

type Props = { params: Promise<{ company: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getCareersPage((await params).company);
  if (!page) return { title: "Not found" };

  const title = `Careers at ${page.company.name}`;
  const description = careers.intro(page.company.name);
  const url = `${siteUrl}/careers/${page.company.slug}`;
  return { title: { absolute: title }, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function CareersPage({ params }: Props) {
  const page = await getCareersPage((await params).company);
  if (!page) notFound();

  return (
    <CareersShell company={page.company}>
      <h1 className="max-w-2xl text-balance font-display text-4xl font-semibold leading-tight sm:text-5xl">
        {careers.intro(page.company.name)}
      </h1>
      {page.company.industry && <p className="mt-3 text-muted">{page.company.industry}</p>}
      {page.company.about && <p className="mt-4 max-w-2xl whitespace-pre-line leading-relaxed">{page.company.about}</p>}
      <div className="mt-10">
        <JobBoard company={page.company.slug} jobs={page.jobs} />
      </div>
    </CareersShell>
  );
}
