/**
 * Token bucket — pure algorithm shared by every store.
 *
 *   capacity     maximum tokens (= the largest burst allowed)
 *   refillPerSec tokens added per second, continuously, up to capacity
 *   cost         tokens one request consumes (default 1)
 *
 * A request is allowed when the refilled balance >= cost; the cost is then
 * subtracted. When rejected, retryAfter = time until enough tokens refill.
 */
export type BucketPolicy = { name: string; capacity: number; refillPerSec: number };
export type BucketState = { tokens: number; updatedAt: number };
export type BucketDecision = { allowed: boolean; remaining: number; retryAfterSec: number; state: BucketState };

export function takeToken(policy: BucketPolicy, prev: BucketState | null, now: number, cost = 1): BucketDecision {
  const start = prev ?? { tokens: policy.capacity, updatedAt: now };
  const elapsedSec = Math.max(0, (now - start.updatedAt) / 1000);
  const available = Math.min(policy.capacity, start.tokens + elapsedSec * policy.refillPerSec);
  if (available >= cost) {
    const tokens = available - cost;
    return { allowed: true, remaining: Math.floor(tokens), retryAfterSec: 0, state: { tokens, updatedAt: now } };
  }
  const deficit = cost - available;
  return {
    allowed: false,
    remaining: 0,
    retryAfterSec: Math.ceil(deficit / policy.refillPerSec),
    state: { tokens: available, updatedAt: now },
  };
}

/** Seconds until an idle bucket is full again — used as the record TTL. */
export function fullRefillSec(policy: BucketPolicy): number {
  return Math.ceil(policy.capacity / policy.refillPerSec);
}

/**
 * Policies. Each key is checked independently, e.g. login checks both
 * "login:ip:<ip>" and "login:acct:<identifier>". Values are documented in
 * docs/SECURITY.md §Rate limiting.
 */
export const POLICIES = {
  loginIp: { name: "login_ip", capacity: 20, refillPerSec: 20 / 900 }, // 20 per 15 min burst
  loginAccount: { name: "login_acct", capacity: 5, refillPerSec: 5 / 900 }, // 5 per 15 min per identifier
  register: { name: "register_ip", capacity: 5, refillPerSec: 5 / 3600 },
  otpSend: { name: "otp_send", capacity: 3, refillPerSec: 3 / 900 }, // per challenge/destination
  otpSendIp: { name: "otp_send_ip", capacity: 10, refillPerSec: 10 / 3600 },
  otpVerify: { name: "otp_verify", capacity: 10, refillPerSec: 10 / 900 },
  forgot: { name: "forgot_ip", capacity: 5, refillPerSec: 5 / 3600 },
  usernameCheck: { name: "username_check", capacity: 30, refillPerSec: 0.5 },
  search: { name: "search", capacity: 30, refillPerSec: 1 },
  upload: { name: "upload", capacity: 10, refillPerSec: 10 / 3600 },
  message: { name: "message", capacity: 30, refillPerSec: 0.5 },
  write: { name: "write", capacity: 20, refillPerSec: 20 / 300 }, // posts, comments, threads
  sensitive: { name: "sensitive", capacity: 5, refillPerSec: 5 / 3600 }, // password change, deletion
} satisfies Record<string, BucketPolicy>;

export type PolicyKey = keyof typeof POLICIES;
