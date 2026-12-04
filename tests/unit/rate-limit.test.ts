import { describe, expect, it } from "vitest";
import { takeToken, fullRefillSec, POLICIES, type BucketPolicy } from "../../src/lib/rate-limit/token-bucket";

const p: BucketPolicy = { name: "t", capacity: 5, refillPerSec: 1 };

describe("token bucket", () => {
  it("allows a burst up to capacity, then rejects with 429 semantics", () => {
    let state = null;
    const t0 = 1_000_000;
    for (let i = 0; i < 5; i++) {
      const d = takeToken(p, state, t0);
      expect(d.allowed).toBe(true);
      state = d.state;
    }
    const rej = takeToken(p, state, t0);
    expect(rej.allowed).toBe(false);
    expect(rej.retryAfterSec).toBe(1);
  });

  it("refills continuously at refillPerSec and never above capacity", () => {
    const empty = { tokens: 0, updatedAt: 0 };
    expect(takeToken(p, empty, 2_500).allowed).toBe(true); // 2.5 tokens
    expect(takeToken(p, empty, 999).allowed).toBe(false);
    const d = takeToken(p, empty, 1_000_000);
    expect(d.state.tokens).toBe(4); // capped at 5, minus 1
  });

  it("supports weighted cost", () => {
    expect(takeToken(p, null, 0, 5).allowed).toBe(true);
    expect(takeToken(p, null, 0, 6).allowed).toBe(false);
  });

  it("login account policy: 5 attempts per 15 minutes", () => {
    const pol = POLICIES.loginAccount;
    let s = null;
    let allowed = 0;
    for (let i = 0; i < 20; i++) {
      const d = takeToken(pol, s, 0);
      if (d.allowed) allowed++;
      s = d.state;
    }
    expect(allowed).toBe(5);
    expect(fullRefillSec(pol)).toBe(900);
  });
});
