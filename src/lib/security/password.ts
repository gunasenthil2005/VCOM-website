import "server-only";
import { hash, verify, type Algorithm } from "@node-rs/argon2";
import { PasswordHistory } from "@/models";
import { randomToken } from "./crypto";
import { checkPwnedPassword } from "./hibp";
import { estimateStrength } from "./password-strength";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/validation/schemas";
import type { Types } from "mongoose";

/**
 * Argon2id, OWASP Password Storage Cheat Sheet baseline:
 * m = 19 MiB, t = 2, p = 1. A unique 16-byte random salt is generated per hash
 * by the library and embedded in the PHC string. @node-rs/argon2 runs on the
 * libuv thread pool, so it does not block the event loop.
 */
const ARGON2_OPTIONS = {
  // Algorithm is an ambient const enum, which isolatedModules cannot read; 2 is Argon2id.
  algorithm: 2 as Algorithm,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const;

export const PASSWORD_HISTORY_DEPTH = 5;

export async function hashPassword(plain: string): Promise<string> {
  if (plain.length > PASSWORD_MAX) throw new Error("password too long"); // never truncate
  return hash(plain, ARGON2_OPTIONS);
}

export async function verifyPassword(phc: string, plain: string): Promise<boolean> {
  if (plain.length > PASSWORD_MAX) return false;
  try {
    return await verify(phc, plain);
  } catch {
    return false;
  }
}

/**
 * A real Argon2id hash of a random secret, computed once per server instance
 * with the SAME parameters as real hashes. Verifying against it costs the same
 * as verifying a real account, so "user not found" is not observably faster.
 */
let dummyHashPromise: Promise<string> | null = null;
export function getDummyHash(): Promise<string> {
  dummyHashPromise ??= hashPassword(randomToken(24));
  return dummyHashPromise;
}

export type PasswordPolicyIssue =
  | { code: "too_short" | "too_long" | "too_weak" | "breached" | "reused"; message: string };

/** Full server-side policy: length, strength, breach corpus, history. */
export async function checkNewPassword(
  plain: string,
  opts: { context?: string[]; userId?: Types.ObjectId | string } = {},
): Promise<PasswordPolicyIssue | null> {
  if (plain.length < PASSWORD_MIN) return { code: "too_short", message: `Use at least ${PASSWORD_MIN} characters.` };
  if (plain.length > PASSWORD_MAX) return { code: "too_long", message: `Use at most ${PASSWORD_MAX} characters.` };
  const s = estimateStrength(plain, opts.context);
  if (s.score < 2) return { code: "too_weak", message: s.feedback[0] ?? "Choose a stronger password." };

  const pwned = await checkPwnedPassword(plain);
  if (pwned.pwned) {
    return {
      code: "breached",
      message: "This password has appeared in a known data breach. Please choose a different one.",
    };
  }
  if (!pwned.checked) console.warn("[vcom] HIBP check unavailable — continuing (fail-open)");

  if (opts.userId) {
    const history = await PasswordHistory.find({ userId: opts.userId })
      .sort({ createdAt: -1 })
      .limit(PASSWORD_HISTORY_DEPTH)
      .lean();
    for (const h of history) {
      if (await verifyPassword(h.passwordHash, plain)) {
        return { code: "reused", message: `You can't reuse any of your last ${PASSWORD_HISTORY_DEPTH} VCOM passwords.` };
      }
    }
  }
  return null;
}

/** Record a hash in history and trim to the retention depth. */
export async function recordPasswordHistory(userId: Types.ObjectId, passwordHash: string) {
  await PasswordHistory.create({ userId, passwordHash });
  const keep = await PasswordHistory.find({ userId }).sort({ createdAt: -1 }).skip(PASSWORD_HISTORY_DEPTH).select("_id").lean();
  if (keep.length) await PasswordHistory.deleteMany({ _id: { $in: keep.map((k) => k._id) } });
}
