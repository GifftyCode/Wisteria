"use client";

import { useState } from "react";
import { Blossom } from "@/components/marketing/blossom";
import { Button } from "@/components/ui/button";
import { authContent } from "@/content/auth";
import { postJson } from "@/lib/api";
import { Notice } from "./notice";
import { useLinkToken } from "./use-link-token";

export function VerifyEmailPanel() {
  const content = authContent.verify;
  const token = useLinkToken();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  // A button, not automatic: email scanners that open links must not use up the token.
  async function confirm() {
    setPending(true);
    setError(null);
    const failure = await postJson("/auth/verify-email", { token });
    setPending(false);
    if (failure) setError(failure.message);
    else setDone(true);
  }

  const next = { label: content.continue, href: authContent.home };

  if (token === undefined) return null;
  if (done) return <Notice title={content.doneTitle} text={content.doneText} action={next} />;
  if (!token) return <Notice title={content.brokenTitle} text={content.brokenText} action={next} />;

  return (
    <div className="text-center">
      <Blossom className="mx-auto size-14" />
      <h1 className="mt-5 font-display text-3xl font-semibold">{content.title}</h1>
      <p className="mt-3 text-muted">{content.subtitle}</p>
      {error && (
        <p role="alert" className="mt-6 rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error}
        </p>
      )}
      <Button className="mt-8" onClick={confirm} disabled={pending}>
        {pending ? content.pending : content.action}
      </Button>
    </div>
  );
}
