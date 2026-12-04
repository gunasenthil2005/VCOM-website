import { parsePhoneNumberFromString } from "libphonenumber-js/max";

/** Lower-case, trim and NFKC-normalize an email. Dots/plus-tags are kept (provider-specific). */
export function normalizeEmail(raw: string): string {
  return raw.normalize("NFKC").trim().toLowerCase();
}

/** Returns an E.164 number ("+919876543210") or null if invalid. A country code is required. */
export function normalizePhone(raw: string): string | null {
  const cleaned = raw.normalize("NFKC").replace(/[\s().-]/g, "");
  if (!cleaned.startsWith("+")) return null;
  const parsed = parsePhoneNumberFromString(cleaned);
  if (!parsed || !parsed.isValid()) return null;
  return parsed.number;
}

export function normalizeUsername(raw: string): string {
  return raw.normalize("NFKC").trim().toLowerCase();
}

export type IdentifierKind = "email" | "phone" | "username";

/** Classify a login identifier without touching the database. */
export function classifyIdentifier(raw: string): { kind: IdentifierKind; value: string } | null {
  const v = raw.normalize("NFKC").trim();
  if (!v || v.length > 254) return null;
  if (v.includes("@")) return { kind: "email", value: normalizeEmail(v) };
  if (/^\+?[\d\s().-]{6,}$/.test(v)) {
    const phone = normalizePhone(v.startsWith("+") ? v : `+${v}`);
    return phone ? { kind: "phone", value: phone } : null;
  }
  return { kind: "username", value: normalizeUsername(v) };
}

/** "priya@example.com" -> "p***a@e******.com" */
export function maskEmail(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  const dot = domain.lastIndexOf(".");
  const host = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : "";
  const m = (s: string) => (s.length <= 2 ? `${s[0] ?? ""}*` : `${s[0]}${"*".repeat(Math.min(s.length - 2, 6))}${s.at(-1)}`);
  return `${m(local)}@${m(host)}${tld}`;
}

/** "+919876543210" -> "+91 ******3210" */
export function maskPhone(e164: string): string {
  const last = e164.slice(-4);
  const cc = e164.slice(0, Math.max(2, e164.length - 10));
  return `${cc} ******${last}`;
}
