"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { request } from "@/lib/api";

export function DeleteApplication({ slug, id }: { slug: string; id: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setPending(true);
    setError(null);
    const { error } = await request(`/organisations/${slug}/applications/${id}`, "DELETE");
    if (error) {
      setError(error.message);
      setPending(false);
      return;
    }
    router.replace("/candidates");
    router.refresh();
  }

  if (!confirming) {
    return (
      <Button variant="ghost" onClick={() => setConfirming(true)}>
        Delete application
      </Button>
    );
  }

  return (
    <div className="rounded-2xl bg-blush px-5 py-4">
      <p className="mb-3 text-sm font-medium">This permanently erases the application and CV. It cannot be undone.</p>
      <div className="flex gap-2">
        <Button onClick={remove} disabled={pending}>
          Yes, delete
        </Button>
        <Button variant="ghost" onClick={() => setConfirming(false)}>
          Keep
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
