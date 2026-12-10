import { cookies } from "next/headers";
import { apiUrl } from "./api-url";

export type User = { id: string; name: string; email: string; emailVerified: boolean };

/** The signed-in user, for server components. */
export async function getCurrentUser(): Promise<User | null> {
  const session = (await cookies()).get("session");
  if (!session) return null;

  const res = await fetch(`${apiUrl}/auth/me`, {
    headers: { cookie: `session=${encodeURIComponent(session.value)}` },
    cache: "no-store",
  });
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`Could not check the session (${res.status})`);
  return ((await res.json()) as { user: User }).user;
}
