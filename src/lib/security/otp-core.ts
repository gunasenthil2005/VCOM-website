import { hmacSha256, numericCode, safeEqual } from "./crypto";

/**
 * Pure OTP primitives (no I/O) so they can be unit-tested in isolation.
 *
 * The stored value is HMAC-SHA256(OTP_HMAC_SECRET, challengeId | purpose | code).
 * Binding the challenge id and purpose means a code issued for one challenge or
 * purpose can never verify another, and a database leak alone does not allow
 * brute-forcing the 10^6 code space offline without the server-side secret.
 */
export const OTP_DIGITS = 6;
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
export const OTP_MAX_SENDS = 5;
export const CHALLENGE_TTL_MS = 15 * 60 * 1000;

export function generateOtp(): string {
  return numericCode(OTP_DIGITS);
}

export function otpHmac(secret: string, challengeId: string, purpose: string, code: string): string {
  return hmacSha256(secret, `${challengeId}|${purpose}|${code}`);
}

export type OtpCheckInput = {
  secret: string;
  challengeId: string;
  purpose: string;
  submitted: string;
  storedHmac: string | null | undefined;
  codeExpiresAt: Date | null | undefined;
  attempts: number;
  maxAttempts: number;
  consumedAt: Date | null | undefined;
  now?: Date;
};

export type OtpCheckResult = "ok" | "invalid" | "expired" | "locked" | "consumed" | "no_code";

export function checkOtp(i: OtpCheckInput): OtpCheckResult {
  const now = i.now ?? new Date();
  if (i.consumedAt) return "consumed";
  if (i.attempts >= i.maxAttempts) return "locked";
  if (!i.storedHmac || !i.codeExpiresAt) return "no_code";
  // Always compute the HMAC so expired/valid paths cost the same.
  const candidate = otpHmac(i.secret, i.challengeId, i.purpose, i.submitted);
  const match = safeEqual(candidate, i.storedHmac);
  if (i.codeExpiresAt.getTime() <= now.getTime()) return "expired";
  return match ? "ok" : "invalid";
}

export function resendWaitMs(lastSentAt: Date | null | undefined, now = new Date()): number {
  if (!lastSentAt) return 0;
  return Math.max(0, lastSentAt.getTime() + OTP_RESEND_COOLDOWN_MS - now.getTime());
}
