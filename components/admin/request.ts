import type { FieldErrors } from "@/lib/schema";

type Result<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; fields: FieldErrors };

/** Calls our API and never throws, so a failed save cannot take the form down with it. */
export async function request<T>(url: string, init: RequestInit): Promise<Result<T>> {
  let response: Response;
  let data = null;
  try {
    response = await fetch(url, init);
    // An error page of the host is not JSON, but a success that cannot be read broke off halfway.
    if (response.status !== 204) {
      data = await response.json().catch((error) => {
        if (response.ok) throw error;
      });
    }
  } catch {
    return { ok: false, status: 0, error: "Could not reach the server. Try again.", fields: {} };
  }
  if (response.ok) return { ok: true, data };
  return {
    ok: false,
    status: response.status,
    // A host can refuse a large file itself, without our JSON.
    error: data?.error ?? (response.status === 413 ? "The file is too large." : "Something went wrong."),
    fields: data?.fields ?? {},
  };
}
