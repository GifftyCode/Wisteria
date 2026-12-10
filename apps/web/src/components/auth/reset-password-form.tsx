"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { authContent } from "@/content/auth";
import { postJson, type ApiError } from "@/lib/api";
import { Field } from "./field";
import { Notice } from "./notice";
import { useLinkToken } from "./use-link-token";

export function ResetPasswordForm() {
  const content = authContent.reset;
  const token = useLinkToken();
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const password = new FormData(event.currentTarget).get("password");
    const failure = await postJson("/auth/reset-password", { token, password });
    setPending(false);
    if (failure) setError(failure);
    else setDone(true);
  }

  if (token === undefined) return null;
  if (done) return <Notice title={content.doneTitle} text={content.doneText} action={authContent.backToSignIn} />;
  if (!token) return <Notice title={content.brokenTitle} text={content.brokenText} action={authContent.newResetLink} />;

  return (
    <>
      <h1 className="font-display text-4xl font-semibold">{content.title}</h1>
      <p className="mt-2 text-muted">{content.subtitle}</p>
      <form method="post" onSubmit={submit} noValidate className="mt-8 space-y-5">
        {error && (
          <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
            {error.message}{" "}
            {!error.fields.password && (
              <Link href={authContent.newResetLink.href} className="underline">
                {authContent.newResetLink.label}
              </Link>
            )}
          </p>
        )}
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          hint="At least 10 characters. A short sentence works well."
          error={error?.fields.password?.[0]}
        />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? content.pending : content.action}
        </Button>
      </form>
    </>
  );
}
