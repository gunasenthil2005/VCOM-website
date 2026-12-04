import "server-only";
import { env } from "@/config/env";
import { connectDB } from "@/lib/mongodb/connect";
import { RateLimitBucket } from "@/models";
import { sha256 } from "@/lib/security/crypto";
import { fullRefillSec, POLICIES, takeToken, type BucketDecision, type BucketPolicy, type PolicyKey } from "./token-bucket";

/**
 * Distributed rate limiting for serverless (no in-memory counters in prod).
 *
 * Store selection:
 *   1. Upstash Redis REST (RATE_LIMIT_STORE_URL/TOKEN) — atomic Lua script.
 *   2. Otherwise MongoDB — one atomic findOneAndUpdate with an aggregation
 *      pipeline that refills and consumes in a single server-side step.
 * Keys are hashed so raw IPs / identifiers are not stored.
 */

const LUA = `
local cap = tonumber(ARGV[1]); local rate = tonumber(ARGV[2]); local now = tonumber(ARGV[3]); local cost = tonumber(ARGV[4]); local ttl = tonumber(ARGV[5])
local s = redis.call('HMGET', KEYS[1], 't', 'u')
local t = tonumber(s[1]) or cap; local u = tonumber(s[2]) or now
local avail = math.min(cap, t + math.max(0, now - u) / 1000 * rate)
local ok = 0
if avail >= cost then avail = avail - cost; ok = 1 end
redis.call('HSET', KEYS[1], 't', avail, 'u', now); redis.call('EXPIRE', KEYS[1], ttl)
return {ok, tostring(avail)}`;

async function viaUpstash(p: BucketPolicy, key: string, now: number, cost: number): Promise<BucketDecision> {
  const { RATE_LIMIT_STORE_URL, RATE_LIMIT_STORE_TOKEN } = env();
  const res = await fetch(RATE_LIMIT_STORE_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${RATE_LIMIT_STORE_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(["EVAL", LUA, "1", key, p.capacity, p.refillPerSec, now, cost, fullRefillSec(p) + 60]),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`rate-limit store ${res.status}`);
  const { result } = (await res.json()) as { result: [number, string] };
  const tokens = Number(result[1]);
  return result[0] === 1
    ? { allowed: true, remaining: Math.floor(tokens), retryAfterSec: 0, state: { tokens, updatedAt: now } }
    : { allowed: false, remaining: 0, retryAfterSec: Math.ceil((cost - tokens) / p.refillPerSec), state: { tokens, updatedAt: now } };
}

async function viaMongo(p: BucketPolicy, key: string, now: number, cost: number): Promise<BucketDecision> {
  await connectDB();
  const nowDate = new Date(now);
  const doc = await RateLimitBucket.findOneAndUpdate(
    { _id: key },
    [
      {
        $set: {
          _avail: {
            $min: [
              p.capacity,
              {
                $add: [
                  { $ifNull: ["$tokens", p.capacity] },
                  { $multiply: [{ $divide: [{ $max: [0, { $subtract: [nowDate, { $ifNull: ["$updatedAt", nowDate] }] }] }, 1000] }, p.refillPerSec] },
                ],
              },
            ],
          },
        },
      },
      {
        $set: {
          _ok: { $gte: ["$_avail", cost] },
          tokens: { $cond: [{ $gte: ["$_avail", cost] }, { $subtract: ["$_avail", cost] }, "$_avail"] },
          updatedAt: nowDate,
          expiresAt: new Date(now + (fullRefillSec(p) + 60) * 1000),
        },
      },
      { $unset: "_avail" },
    ],
    { upsert: true, new: true, lean: true },
  );
  const d = doc as unknown as { tokens: number; _ok: boolean };
  return d._ok
    ? { allowed: true, remaining: Math.floor(d.tokens), retryAfterSec: 0, state: { tokens: d.tokens, updatedAt: now } }
    : { allowed: false, remaining: 0, retryAfterSec: Math.ceil((cost - d.tokens) / p.refillPerSec), state: { tokens: d.tokens, updatedAt: now } };
}

/** In-process store — ONLY used by unit tests (NODE_ENV=test). */
const memory = new Map<string, { tokens: number; updatedAt: number }>();
/** Test-only: clear in-process buckets (no effect on Mongo/Redis stores). */
export function __resetTestRateLimits() {
  if (process.env.NODE_ENV === "test") memory.clear();
}

export async function rateLimit(policyKey: PolicyKey, subject: string, cost = 1): Promise<BucketDecision> {
  const p = POLICIES[policyKey];
  const key = `${p.name}:${sha256(subject).slice(0, 32)}`;
  const now = Date.now();
  if (env().NODE_ENV === "test") {
    const d = takeToken(p, memory.get(key) ?? null, now, cost);
    memory.set(key, d.state);
    return d;
  }
  try {
    return env().RATE_LIMIT_STORE_URL ? await viaUpstash(p, key, now, cost) : await viaMongo(p, key, now, cost);
  } catch (err) {
    // Fail closed for authentication policies, open for low-risk reads.
    console.error("[vcom] rate-limit store error", (err as Error).message);
    const failClosed = ["loginIp", "loginAccount", "register", "otpSend", "otpSendIp", "otpVerify", "forgot", "sensitive"].includes(policyKey);
    return { allowed: !failClosed, remaining: 0, retryAfterSec: failClosed ? 30 : 0, state: { tokens: 0, updatedAt: now } };
  }
}

/** Check several buckets; all must allow. Returns the strictest rejection. */
export async function rateLimitAll(checks: Array<[PolicyKey, string]>): Promise<BucketDecision> {
  const results = await Promise.all(checks.map(([k, s]) => rateLimit(k, s)));
  const rejected = results.filter((r) => !r.allowed).sort((a, b) => b.retryAfterSec - a.retryAfterSec);
  return rejected[0] ?? results[0]!;
}
