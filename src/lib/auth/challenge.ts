import "server-only";
import type { Types } from "mongoose";
import { env } from "@/config/env";
import { connectDB } from "@/lib/mongodb/connect";
import { VerificationChallenge, type OtpPurpose, type VerificationChallengeDoc } from "@/models";
import { randomToken, sha256 } from "@/lib/security/crypto";
import {
  CHALLENGE_TTL_MS, OTP_MAX_ATTEMPTS, OTP_MAX_SENDS, OTP_TTL_MS, checkOtp, generateOtp, otpHmac, resendWaitMs,
  type OtpCheckResult,
} from "@/lib/security/otp-core";
import { sendOtp, type Channel } from "@/lib/delivery";
import { maskEmail, maskPhone } from "@/lib/validation/normalize";
import { COOKIE, clearCookie, readCookie, setSecureCookie } from "./cookies";

/**
 * OTP challenge lifecycle. A challenge is identified by an opaque token in the
 * HttpOnly "pending" cookie — never by an id the client can choose — so a code
 * can only be verified from the browser that started the flow.
 */

export type ChannelOption = { channel: Channel; masked: string };

export async function startChallenge(opts: {
  userId: Types.ObjectId | null; // null => decoy (no account): behaves identically, never verifies
  purpose: OtpPurpose;
  destinations: Partial<Record<Channel, string>>;
  rememberMe?: boolean;
  payload?: Record<string, unknown>;
}) {
  await connectDB();
  // Invalidate any earlier open challenge of the same purpose for this user.
  if (opts.userId) {
    await VerificationChallenge.updateMany(
      { userId: opts.userId, purpose: opts.purpose, consumedAt: null },
      { consumedAt: new Date(), codeHmac: null },
    );
  }
  const token = randomToken(32);
  const allowed = (Object.keys(opts.destinations) as Channel[]).filter((c) => opts.destinations[c]);
  const doc = await VerificationChallenge.create({
    tokenHash: sha256(token),
    userId: opts.userId,
    purpose: opts.purpose,
    allowedChannels: allowed,
    channel: allowed.length === 1 ? allowed[0] : null,
    destination: allowed.length === 1 ? opts.destinations[allowed[0]!] : null,
    payload: { ...(opts.payload ?? {}), destinations: opts.destinations },
    rememberMe: !!opts.rememberMe,
    maxAttempts: OTP_MAX_ATTEMPTS,
    expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
  });
  await setSecureCookie(COOKIE.pending, token, { maxAgeSec: CHALLENGE_TTL_MS / 1000 });
  const options: ChannelOption[] = allowed.map((c) => ({
    channel: c,
    masked: c === "email" ? maskEmail(opts.destinations[c]!) : maskPhone(opts.destinations[c]!),
  }));
  return { challenge: doc, options };
}

export async function loadPendingChallenge(): Promise<VerificationChallengeDoc | null> {
  const token = await readCookie(COOKIE.pending);
  if (!token || token.length > 100) return null;
  await connectDB();
  return VerificationChallenge.findOne({ tokenHash: sha256(token), consumedAt: null, expiresAt: { $gt: new Date() } })
    .select("+codeHmac +destination +payload")
    .lean<VerificationChallengeDoc>();
}

export type SendResult =
  | { ok: true; masked: string; codeExpiresAt: Date; resendAvailableAt: Date }
  | { ok: false; reason: "cooldown" | "limit" | "channel" | "delivery"; retryAfterSec?: number };

/** Generate a fresh code (old one invalidated), store only its HMAC, deliver. */
export async function issueCode(ch: VerificationChallengeDoc, channel?: Channel): Promise<SendResult> {
  const useChannel = (channel ?? ch.channel ?? ch.allowedChannels[0]) as Channel | undefined;
  if (!useChannel || !(ch.allowedChannels as string[]).includes(useChannel)) return { ok: false, reason: "channel" };
  const wait = resendWaitMs(ch.lastSentAt);
  if (wait > 0) return { ok: false, reason: "cooldown", retryAfterSec: Math.ceil(wait / 1000) };
  if (ch.sendCount >= OTP_MAX_SENDS) return { ok: false, reason: "limit" };

  const destinations = ((ch.payload as { destinations?: Record<string, string> } | null)?.destinations ?? {}) as Record<Channel, string>;
  const to = destinations[useChannel];
  const code = generateOtp();
  const now = new Date();
  const codeExpiresAt = new Date(now.getTime() + OTP_TTL_MS);

  // Atomic guard against two concurrent sends racing past the cooldown.
  const updated = await VerificationChallenge.updateOne(
    { _id: ch._id, sendCount: ch.sendCount, consumedAt: null },
    {
      $set: {
        codeHmac: otpHmac(env().OTP_HMAC_SECRET, String(ch._id), ch.purpose, code),
        codeExpiresAt, channel: useChannel, destination: to ?? null, lastSentAt: now, attempts: 0,
      },
      $inc: { sendCount: 1 },
    },
  );
  if (updated.modifiedCount !== 1) return { ok: false, reason: "cooldown", retryAfterSec: 5 };

  const masked = to ? (useChannel === "email" ? maskEmail(to) : maskPhone(to)) : "";
  // Decoy challenges (no account) skip delivery but otherwise behave identically.
  if (ch.userId && to) {
    try {
      await sendOtp(useChannel, to, code, ch.purpose);
    } catch (e) {
      console.error("[vcom] OTP delivery failed", (e as Error).message);
      return { ok: false, reason: "delivery" };
    }
  }
  return { ok: true, masked, codeExpiresAt, resendAvailableAt: new Date(now.getTime() + 60_000) };
}

/** Verify a submitted code; on success the challenge is consumed atomically (no reuse). */
export async function verifyCode(ch: VerificationChallengeDoc, submitted: string): Promise<OtpCheckResult> {
  const result = checkOtp({
    secret: env().OTP_HMAC_SECRET,
    challengeId: String(ch._id),
    purpose: ch.purpose,
    submitted,
    storedHmac: ch.codeHmac,
    codeExpiresAt: ch.codeExpiresAt,
    attempts: ch.attempts,
    maxAttempts: ch.maxAttempts,
    consumedAt: ch.consumedAt,
  });
  if (result === "ok" && ch.userId) {
    const r = await VerificationChallenge.updateOne(
      { _id: ch._id, consumedAt: null, attempts: ch.attempts },
      { consumedAt: new Date(), codeHmac: null },
    );
    if (r.modifiedCount === 1) {
      await clearCookie(COOKIE.pending);
      return "ok";
    }
    return "consumed";
  }
  // Decoys never verify. Every miss counts toward the attempt limit.
  await VerificationChallenge.updateOne({ _id: ch._id }, { $inc: { attempts: 1 } });
  return result === "ok" ? "invalid" : result;
}

export function challengePublicState(ch: VerificationChallengeDoc) {
  const destinations = ((ch.payload as { destinations?: Record<string, string> } | null)?.destinations ?? {}) as Record<Channel, string>;
  return {
    purpose: ch.purpose,
    channel: ch.channel,
    options: ch.allowedChannels.map((c) => ({
      channel: c,
      masked: destinations[c] ? (c === "email" ? maskEmail(destinations[c]) : maskPhone(destinations[c])) : "",
    })),
    codeExpiresAt: ch.codeExpiresAt,
    resendAvailableAt: ch.lastSentAt ? new Date(new Date(ch.lastSentAt).getTime() + 60_000) : null,
    attemptsLeft: Math.max(0, ch.maxAttempts - ch.attempts),
  };
}
