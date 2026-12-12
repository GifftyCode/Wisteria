export type ApiError = { message: string; fields: Record<string, string[]> };

export type ApiResult<T> = { data: T; error: null } | { data: null; error: ApiError };

const unreachable = "We could not reach the server. Please try again.";

const failed = (message: string, fields: ApiError["fields"] = {}) => ({ data: null, error: { message, fields } });

async function send<T>(path: string, init: RequestInit): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`/api${path}`, init);
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (res.ok) return { data: data as T, error: null };
    return failed(data?.error ?? unreachable, data?.fields);
  } catch {
    return failed(unreachable);
  }
}

/** Calls the API from the browser. */
export function request<T = null>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
  body?: unknown,
) {
  return send<T>(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

/** POSTs a form that includes files. Resolves to null on success. */
export async function postForm(path: string, form: FormData) {
  return (await send(path, { method: "POST", body: form })).error;
}

/** POSTs JSON. Resolves to null on success. */
export async function postJson(path: string, body?: unknown) {
  return (await request(path, "POST", body)).error;
}
