"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SelectField } from "@/components/auth/select-field";
import { Button } from "@/components/ui/button";
import { replyDayOptions } from "@/content/care";
import { request } from "@/lib/api";

export function ReplyPromiseForm({ slug, replyDays }: { slug: string; replyDays: number | null }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);
  const [pending, setPending] = useState(false);

  // Keeps a value saved some other way selectable.
  const choices = [...new Set([...replyDayOptions, ...(replyDays === null ? [] : [replyDays])])].sort((a, b) => a - b);
  const options = [
    ...choices.map((days) => ({ value: String(days), label: `Within ${days} days` })),
    { value: "none", label: "No promise" },
  ];

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("replyDays");
    setPending(true);
    setMessage(null);
    const { error } = await request(`/organisations/${slug}`, "PATCH", {
      replyDays: value === "none" ? null : Number(value),
    });
    setPending(false);
    setMessage(error ? { text: error.message, failed: true } : { text: "Saved", failed: false });
    if (!error) router.refresh();
  }

  return (
    <form method="post" onSubmit={save} className="max-w-sm space-y-4">
      <SelectField label="We reply to candidates" name="replyDays" options={options} defaultValue={String(replyDays ?? "none")} />
      <p className="text-sm text-muted">
        Candidates see this on your careers page. A change applies to applications and replies from now on.
      </p>
      {message && (
        <p role="status" className={`rounded-2xl px-4 py-3 text-sm font-medium ${message.failed ? "bg-blush" : "bg-sage"}`}>
          {message.text}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        Save
      </Button>
    </form>
  );
}
