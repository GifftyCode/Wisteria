import { cookies } from "next/headers";
import { apiUrl } from "./api-url";

export type User = { id: string; name: string; email: string; emailVerified: boolean };

export type Organisation = {
  id: string;
  name: string;
  slug: string;
  industry: string | null;
  size: string;
  country: string;
  currency: string;
  timeZone: string;
  role: "owner" | "hr_admin" | "recruiter" | "hiring_manager" | "interviewer";
};

/** GETs from the API as the visitor. Null means they are not signed in. */
async function getAsVisitor<T>(path: string): Promise<T | null> {
  const session = (await cookies()).get("session");
  if (!session) return null;

  const res = await fetch(`${apiUrl}${path}`, {
    headers: { cookie: `session=${encodeURIComponent(session.value)}` },
    cache: "no-store",
  });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`Request to ${path} failed (${res.status})`);
  return (await res.json()) as T;
}

/** The signed-in user, for server components. */
export async function getCurrentUser() {
  return (await getAsVisitor<{ user: User }>("/auth/me"))?.user ?? null;
}

/** The organisations the signed-in user belongs to, oldest membership first. */
export async function getOrganisations() {
  return (await getAsVisitor<{ organisations: Organisation[] }>("/organisations"))?.organisations ?? [];
}
