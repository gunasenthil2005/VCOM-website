/**
 * Thin, safe wrapper over localStorage. Temporary persistence for the demo —
 * swap these for API calls once the backend exists.
 */
export const STORAGE_KEYS = {
  interests: "vcom.interests",
  likes: "vcom.likes",
  following: "vcom.following",
} as const;

export function readJSON<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked — ignore for the prototype */
  }
}
