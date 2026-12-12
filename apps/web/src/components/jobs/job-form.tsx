"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/auth/field";
import { SelectField } from "@/components/auth/select-field";
import { TextareaField } from "@/components/auth/textarea-field";
import { Button, buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { employmentTypes, experienceLevels, salaryPeriods, toOptions, workArrangements } from "@/content/jobs";
import { onboarding } from "@/content/onboarding";
import { request, type ApiError } from "@/lib/api";
import type { Job, Organisation } from "@/lib/session";

type Props = {
  organisation: Pick<Organisation, "slug" | "country" | "currency">;
  countries: { value: string; label: string }[];
  job?: Job;
};

export function JobForm({ organisation, countries, job }: Props) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);

  // The company's currency and any currency already on the job are always offered.
  const currencies = [...onboarding.currencies];
  for (const code of [organisation.currency, job?.currency]) {
    if (code && !currencies.some((option) => option.value === code)) currencies.push({ value: code, label: code });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const values = Object.fromEntries(new FormData(event.currentTarget));
    const path = `/organisations/${organisation.slug}/jobs`;
    const { data, error } = await request<{ job: Job }>(job ? `${path}/${job.id}` : path, job ? "PUT" : "POST", {
      ...values,
      requirements: String(values.requirements).split("\n"),
    });

    if (error) {
      setError(error);
      setPending(false);
      return;
    }
    router.push(`/jobs/${data.job.id}`);
    router.refresh();
  }

  const fieldError = (name: string) =>
    error && Object.entries(error.fields).find(([key]) => key === name || key.startsWith(`${name}.`))?.[1][0];

  return (
    <form method="post" onSubmit={submit} noValidate className="space-y-6">
      <Card className="space-y-5">
        <h2 className="font-display text-xl font-semibold">The role</h2>
        <Field label="Job title" name="title" defaultValue={job?.title} required error={fieldError("title") ?? undefined} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Department (optional)" name="department" defaultValue={job?.department ?? ""} />
          <Field label="Open positions" name="positions" type="number" min={1} defaultValue={job?.positions ?? 1} />
          <SelectField
            label="Employment type"
            name="employmentType"
            defaultValue={job?.employmentType ?? "full_time"}
            options={toOptions(employmentTypes)}
          />
          <SelectField
            label="Experience level"
            name="experienceLevel"
            defaultValue={job?.experienceLevel ?? "mid"}
            options={toOptions(experienceLevels)}
          />
        </div>
      </Card>

      <Card className="space-y-5">
        <h2 className="font-display text-xl font-semibold">Where</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <SelectField
            label="Arrangement"
            name="workArrangement"
            defaultValue={job?.workArrangement ?? "on_site"}
            options={toOptions(workArrangements)}
          />
          <SelectField
            label="Country"
            name="country"
            defaultValue={job ? (job.country ?? "") : organisation.country}
            options={[{ value: "", label: "Anywhere" }, ...countries]}
            error={fieldError("country") ?? undefined}
          />
          <Field label="City (optional)" name="city" defaultValue={job?.city ?? ""} />
        </div>
      </Card>

      <Card className="space-y-5">
        <h2 className="font-display text-xl font-semibold">Pay</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Currency"
            name="currency"
            defaultValue={job?.currency ?? organisation.currency}
            options={currencies}
          />
          <SelectField
            label="Paid"
            name="salaryPeriod"
            defaultValue={job?.salaryPeriod ?? (organisation.currency === "NGN" ? "month" : "year")}
            options={toOptions(salaryPeriods)}
          />
          <Field
            label="Lowest salary (optional)"
            name="salaryMin"
            inputMode="numeric"
            defaultValue={job?.salaryMin?.toLocaleString("en") ?? ""}
            error={fieldError("salaryMin") ?? undefined}
          />
          <Field
            label="Highest salary (optional)"
            name="salaryMax"
            inputMode="numeric"
            defaultValue={job?.salaryMax?.toLocaleString("en") ?? ""}
            error={fieldError("salaryMax") ?? undefined}
          />
        </div>
      </Card>

      <Card className="space-y-5">
        <h2 className="font-display text-xl font-semibold">The details</h2>
        <TextareaField
          label="Description"
          name="description"
          rows={7}
          defaultValue={job?.description}
          hint="What will this person do, and why does it matter?"
          error={fieldError("description") ?? undefined}
        />
        <TextareaField
          label="Requirements"
          name="requirements"
          rows={6}
          defaultValue={job?.requirements.join("\n")}
          hint="One per line. Be specific: each will be checked against a CV."
          error={fieldError("requirements") ?? undefined}
        />
        <Field
          label="Closing date (optional)"
          name="closesOn"
          type="date"
          defaultValue={job?.closesOn ?? ""}
          error={fieldError("closesOn") ?? undefined}
        />
      </Card>

      {error && (
        <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error.message}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link href={job ? `/jobs/${job.id}` : "/jobs"} className={buttonClasses("ghost")}>
          Cancel
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : job ? "Save changes" : "Save draft"}
        </Button>
      </div>
    </form>
  );
}
