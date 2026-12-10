export type ApiError = { message: string; fields: Record<string, string[]> };

const unreachable = "We could not reach the server. Please try again.";

/** POSTs JSON from the browser. Resolves to null on success. */
export async function postJson(path: string, body?: unknown): Promise<ApiError | null> {
  try {
    const res = await fetch(`/api${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.ok) return null;
    const data = await res.json().catch(() => null);
    return { message: data?.error ?? unreachable, fields: data?.fields ?? {} };
  } catch {
    return { message: unreachable, fields: {} };
  }
}
