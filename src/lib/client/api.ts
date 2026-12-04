"use client";

/**
 * Browser API client. Adds the CSRF header the middleware requires on every
 * state-changing request and unwraps the { ok, data | error } envelope.
 */
export type ApiFailure = { code: string; message: string; fields?: Record<string, string>; retryAfterSec?: number };
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiFailure };

export async function api<T>(path: string, init: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<ApiResult<T>> {
  const method = init.method ?? (init.body !== undefined ? "POST" : "GET");
  try {
    const res = await fetch(path, {
      method,
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(method !== "GET" ? { "X-VCOM-Request": "1" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: init.signal,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as ApiResult<T> | null;
    if (!json) return { ok: false, error: { code: "network", message: "Unexpected response. Please try again." } };
    if (!json.ok) {
      const ra = res.headers.get("retry-after");
      return { ok: false, error: { ...json.error, ...(ra ? { retryAfterSec: Number(ra) } : {}) } };
    }
    return json;
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    return { ok: false, error: { code: "network", message: "You appear to be offline. Check your connection and try again." } };
  }
}
