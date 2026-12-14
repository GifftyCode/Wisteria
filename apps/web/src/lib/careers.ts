import { cache } from "react";
import { apiUrl } from "./api-url";
import type { Job } from "./session";

export type PublicJob = Omit<Job, "status">;
export type Company = {
  name: string;
  slug: string;
  industry: string | null;
  country: string;
  replyDays: number | null;
  about: string | null;
  brandColour: string | null;
  logo: string | null;
};

/** Public data: no cookies are sent. Null means there is nothing to show. */
async function getPublic<T>(path: string): Promise<T | null> {
  const res = await fetch(`${apiUrl}${path}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Request to ${path} failed (${res.status})`);
  return (await res.json()) as T;
}

// `cache` lets a page and its metadata share one request.
export const getCareersPage = cache((slug: string) =>
  getPublic<{ company: Company; jobs: PublicJob[] }>(`/careers/${encodeURIComponent(slug)}`),
);

export const getCareersJob = cache((slug: string, id: string) =>
  getPublic<{ company: Company; job: PublicJob; consentText: string }>(
    `/careers/${encodeURIComponent(slug)}/jobs/${encodeURIComponent(id)}`,
  ),
);
