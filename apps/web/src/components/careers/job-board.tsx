"use client";

import Link from "next/link";
import { useState } from "react";
import { Blossom } from "@/components/marketing/blossom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chevron } from "@/components/ui/chevron";
import { careers } from "@/content/careers";
import { employmentTypes, workArrangements } from "@/content/jobs";
import type { PublicJob } from "@/lib/careers";
import { filterJobs, noFilters, type Filters } from "@/lib/job-filters";
import { formatPlace, formatSalary } from "@/lib/job-format";

const control =
  "w-full rounded-full border border-lilac bg-petal px-4 py-3 text-sm outline-none focus:border-plum focus:ring-4 focus:ring-lilac";

/** A dropdown listing only the values that open jobs actually have. */
function Filter({
  label,
  value,
  values,
  names,
  onChange,
}: {
  label: string;
  value: string;
  values: string[];
  names?: Record<string, string>;
  onChange: (value: string) => void;
}) {
  if (values.length < 2) return null;
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${control} appearance-none pr-11`}
      >
        <option value="">{label}: all</option>
        {values.map((option) => (
          <option key={option} value={option}>
            {names?.[option] ?? option}
          </option>
        ))}
      </select>
      <Chevron />
    </div>
  );
}

const distinct = (values: (string | null)[]) => [...new Set(values.filter((value): value is string => !!value))].sort();

export function JobBoard({ company, jobs }: { company: string; jobs: PublicJob[] }) {
  const [filters, setFilters] = useState<Filters>(noFilters);
  const set = (key: keyof Filters) => (value: string) => setFilters((current) => ({ ...current, [key]: value }));
  const found = filterJobs(jobs, filters);
  const empty = jobs.length === 0 ? careers.noJobs : careers.noMatches;

  return (
    <>
      {jobs.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="search"
            aria-label="Search roles"
            placeholder="Search roles or places"
            value={filters.search}
            onChange={(event) => set("search")(event.target.value)}
            className={control}
          />
          <Filter label="Department" value={filters.department} values={distinct(jobs.map((job) => job.department))} onChange={set("department")} />
          <Filter label="Work" value={filters.arrangement} values={distinct(jobs.map((job) => job.workArrangement))} names={workArrangements} onChange={set("arrangement")} />
          <Filter label="Type" value={filters.type} values={distinct(jobs.map((job) => job.employmentType))} names={employmentTypes} onChange={set("type")} />
        </div>
      )}

      <p role="status" className="mb-3 text-sm text-muted">
        {found.length} open {found.length === 1 ? "role" : "roles"}
      </p>

      {found.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-16 text-center">
          <Blossom className="size-14" />
          <h2 className="font-display text-2xl font-semibold">{empty.title}</h2>
          <p className="text-muted">{empty.text}</p>
          {jobs.length > 0 && (
            <Button variant="secondary" onClick={() => setFilters(noFilters)}>
              Clear filters
            </Button>
          )}
        </Card>
      ) : (
        <ul className="space-y-4">
          {found.map((job) => (
            <li key={job.id}>
              <Link href={`/careers/${company}/${job.id}`} className="block rounded-card">
                <Card className="transition-transform duration-200 hover:-translate-y-0.5">
                  <h2 className="font-display text-xl font-semibold">{job.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    {[job.department, formatPlace(job), workArrangements[job.workArrangement], employmentTypes[job.employmentType]]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p className="mt-3 text-sm font-semibold text-plum">{formatSalary(job)}</p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
