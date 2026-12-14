"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { fairReview } from "@/content/candidates";
import { request } from "@/lib/api";

export function FairReviewToggle({ slug, on }: { slug: string; on: boolean }) {
  const router = useRouter();
  const [checked, setChecked] = useState(on);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(next: boolean) {
    setChecked(next);
    setPending(true);
    setError(null);
    const { error } = await request(`/organisations/${slug}`, "PATCH", { fairReview: next });
    setPending(false);
    if (error) {
      setChecked(!next);
      setError(error.message);
      return;
    }
    router.refresh();
  }

  return (
    <div className="max-w-md space-y-3">
      <label className="flex items-center gap-3 font-semibold">
        <input
          type="checkbox"
          name="fairReview"
          checked={checked}
          disabled={pending}
          onChange={(event) => change(event.target.checked)}
          className="size-5 accent-plum"
        />
        Screen without names
      </label>
      <p className="text-sm text-muted">{fairReview.about}</p>
      {error && (
        <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
