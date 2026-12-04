import { createHash } from "node:crypto";

/**
 * Have I Been Pwned — Pwned Passwords range API (k-anonymity).
 *
 * Only the first 5 hex characters of the SHA-1 hash leave the server. HIBP
 * returns every suffix sharing that prefix (with "Add-Padding" so response size
 * does not leak the count) and the match is done locally. Neither the password
 * nor its full hash is ever sent.
 *
 * Limitation: this detects passwords that appear in KNOWN public breach corpora.
 * It cannot tell whether a password is in use on any other website.
 */
export type PwnedResult = { pwned: boolean; count: number; checked: boolean };

export function sha1Parts(password: string): { prefix: string; suffix: string } {
  const hex = createHash("sha1").update(password, "utf8").digest("hex").toUpperCase();
  return { prefix: hex.slice(0, 5), suffix: hex.slice(5) };
}

/** Parse the "SUFFIX:COUNT" lines returned by the range endpoint. */
export function findSuffixCount(body: string, suffix: string): number {
  for (const line of body.split(/\r?\n/)) {
    const [s, c] = line.trim().split(":");
    if (s === suffix) return Number.parseInt(c ?? "0", 10) || 0;
  }
  return 0;
}

export async function checkPwnedPassword(
  password: string,
  opts: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<PwnedResult> {
  const { prefix, suffix } = sha1Parts(password);
  const f = opts.fetchImpl ?? fetch;
  try {
    const res = await f(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { "Add-Padding": "true", "User-Agent": "VCOM-breach-check" },
      signal: AbortSignal.timeout(opts.timeoutMs ?? 2500),
      cache: "no-store",
    });
    if (!res.ok) return { pwned: false, count: 0, checked: false };
    const count = findSuffixCount(await res.text(), suffix);
    // Padding entries have count 0, so only count > 0 is a real hit.
    return { pwned: count > 0, count, checked: true };
  } catch {
    // Fail open (availability) but report checked:false so callers can log it.
    return { pwned: false, count: 0, checked: false };
  }
}
