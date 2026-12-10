"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { authContent } from "@/content/auth";
import { postJson, type ApiError } from "@/lib/api";
import { Field } from "./field";
import { Notice } from "./notice";

export function ForgotPasswordForm() {
  const content = authContent.forgot;
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const failure = await postJson("/auth/forgot-password", Object.fromEntries(new FormData(event.currentTarget)));
    setPending(false);
    if (failure) setError(failure);
    else setSent(true);
  }

  if (sent) return <Notice title={content.sentTitle} text={content.sentText} action={authContent.backToSignIn} />;

  return (
    <>
      <h1 className="font-display text-4xl font-semibold">{content.title}</h1>
      <p className="mt-2 text-muted">{content.subtitle}</p>
      <form method="post" onSubmit={submit} noValidate className="mt-8 space-y-5">
        {error && (
          <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
            {error.message}
          </p>
        )}
        <Field label="Work email" name="email" type="email" autoComplete="email" required error={error?.fields.email?.[0]} />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? content.pending : content.action}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href={authContent.backToSignIn.href} className="font-semibold text-plum underline underline-offset-4">
          {authContent.backToSignIn.label}
        </Link>
      </p>
    </>
  );
}
