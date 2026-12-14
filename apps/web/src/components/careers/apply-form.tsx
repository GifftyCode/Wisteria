"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/auth/field";
import { TextareaField } from "@/components/auth/textarea-field";
import { Blossom } from "@/components/marketing/blossom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { careers } from "@/content/careers";
import { postForm, type ApiError } from "@/lib/api";

const maxCvBytes = 5 * 1024 * 1024;

export function ApplyForm({ path, company, consentText }: { path: string; company: string; consentText: string }) {
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const cv = form.get("cv");
    // Saves a slow upload that the server would refuse anyway.
    if (cv instanceof File && cv.size > maxCvBytes) {
      return setError({ message: careers.form.checkFields, fields: { cv: [careers.form.tooLarge] } });
    }

    setPending(true);
    setError(null);
    const failure = await postForm(path, form);
    setPending(false);
    if (failure) setError(failure);
    else setSent(true);
  }

  if (sent) {
    return (
      <Card className="flex flex-col items-center gap-3 py-14 text-center">
        <Blossom className="size-14" />
        <h2 role="status" className="font-display text-2xl font-semibold">
          {careers.form.sentTitle}
        </h2>
        <p className="max-w-sm text-muted">{careers.form.sentText(company)}</p>
      </Card>
    );
  }

  const fieldError = (name: string) => error?.fields[name]?.[0];

  return (
    <Card>
      <h2 className="font-display text-2xl font-semibold">{careers.form.title}</h2>
      <form method="post" encType="multipart/form-data" onSubmit={submit} noValidate className="mt-6 space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Your name" name="name" autoComplete="name" required error={fieldError("name")} />
          <Field label="Email" name="email" type="email" autoComplete="email" required error={fieldError("email")} />
          <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" error={fieldError("phone")} />
          <Field label="Portfolio or profile link (optional)" name="link" type="url" placeholder="https://" error={fieldError("link")} />
        </div>

        <div>
          <label htmlFor="cv" className="mb-1.5 block text-sm font-semibold">
            Your CV
          </label>
          <input
            id="cv"
            name="cv"
            type="file"
            accept=".pdf,.doc,.docx"
            required
            aria-invalid={fieldError("cv") ? true : undefined}
            aria-describedby="cv-note"
            className="w-full rounded-2xl border border-dashed border-plum/40 bg-mist p-4 text-sm file:mr-4 file:rounded-full file:border-0 file:bg-lilac file:px-4 file:py-2 file:font-semibold file:text-ink aria-invalid:border-[#a33b62]"
          />
          <p id="cv-note" className={`mt-1.5 text-sm ${fieldError("cv") ? "text-[#a33b62]" : "text-muted"}`}>
            {fieldError("cv") ?? "PDF or Word, up to 5 MB."}
          </p>
        </div>

        <TextareaField label="Anything you would like to add? (optional)" name="coverLetter" rows={4} error={fieldError("coverLetter")} />

        {/* Hidden from people; bots that fill every box give themselves away. */}
        <div aria-hidden="true" className="absolute -left-[9999px]">
          <label htmlFor="website">Leave this empty</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <div>
          <label className="flex gap-3 text-sm">
            <input type="checkbox" name="consent" value="yes" required className="mt-0.5 size-5 shrink-0 accent-plum" />
            <span>{consentText}</span>
          </label>
          {/* Opens separately so a half filled form is not lost. */}
          <Link href="/privacy" target="_blank" className="mt-1.5 ml-8 inline-block text-sm font-semibold text-plum underline underline-offset-2">
            {careers.form.privacyLink}
          </Link>
          {fieldError("consent") && <p className="mt-1.5 text-sm text-[#a33b62]">{fieldError("consent")}</p>}
        </div>

        {error && (
          <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
            {error.message}
          </p>
        )}
        <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
          {pending ? careers.form.pending : careers.form.action}
        </Button>
      </form>
    </Card>
  );
}
