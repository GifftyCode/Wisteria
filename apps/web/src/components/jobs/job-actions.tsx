"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { request, type ApiError } from "@/lib/api";
import type { Job } from "@/lib/session";

export function JobActions({ slug, job }: { slug: string; job: Job }) {
  const router = useRouter();
  const [error, setError] = useState<ApiError | null>(null);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const path = `/organisations/${slug}/jobs/${job.id}`;

  async function move(status: Job["status"]) {
    setPending(true);
    setError(null);
    const { error } = await request(`${path}/status`, "POST", { status });
    setPending(false);
    if (error) return setError(error);
    router.refresh();
  }

  async function remove() {
    setPending(true);
    setError(null);
    const { error } = await request(path, "DELETE");
    if (error) {
      setError(error);
      setPending(false);
      return;
    }
    router.replace("/jobs");
    router.refresh();
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {job.status !== "published" && (
          <Button onClick={() => move("published")} disabled={pending}>
            {job.status === "closed" ? "Reopen" : "Publish"}
          </Button>
        )}
        {job.status === "published" && (
          <Button onClick={() => move("closed")} disabled={pending}>
            Close job
          </Button>
        )}
        <Link href={`/jobs/${job.id}/edit`} className={buttonClasses("secondary")}>
          Edit
        </Link>
        {job.status === "published" && (
          <Button variant="ghost" onClick={() => move("draft")} disabled={pending}>
            Unpublish
          </Button>
        )}
        {!job.publishedAt &&
          (confirming ? (
            <>
              <Button variant="ghost" onClick={remove} disabled={pending}>
                Yes, delete
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)}>
                Keep
              </Button>
            </>
          ) : (
            <Button variant="ghost" onClick={() => setConfirming(true)}>
              Delete draft
            </Button>
          ))}
      </div>
      {error && (
        <div role="alert" className="mt-4 rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          <p>{error.message}</p>
          {Object.keys(error.fields).length > 0 && (
            <ul className="mt-2 list-disc pl-5">
              {Object.entries(error.fields).map(([field, messages]) => (
                <li key={field}>{messages[0]}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
