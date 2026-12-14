"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Field } from "@/components/auth/field";
import { TextareaField } from "@/components/auth/textarea-field";
import { Button } from "@/components/ui/button";
import { tracker } from "@/content/tracker";
import { request, type ApiError } from "@/lib/api";

export function OfferResponse({ path }: { path: string }) {
  const router = useRouter();
  const [declining, setDeclining] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const words = tracker.offer;

  async function answer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    const { error } = await request(path, "POST", {
      response: declining ? "decline" : "accept",
      name: form.get("name") ?? undefined,
      reason: form.get("reason") ?? undefined,
    });
    setPending(false);
    setError(error);
    router.refresh();
  }

  return (
    <form method="post" onSubmit={answer} noValidate className="space-y-4">
      {declining ? (
        <TextareaField label={words.reason} name="reason" rows={3} maxLength={1000} />
      ) : (
        <Field label={words.name} name="name" autoComplete="name" maxLength={100} error={error?.fields.name?.[0]} />
      )}
      {error && Object.keys(error.fields).length === 0 && (
        <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {declining ? words.declineConfirm : words.accept}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setDeclining(!declining);
            setError(null);
          }}
        >
          {declining ? words.back : words.declineStart}
        </Button>
      </div>
    </form>
  );
}
