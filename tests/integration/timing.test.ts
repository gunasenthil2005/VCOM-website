import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { jsonReq, noParams, startDb, stopDb, jar } from "./helpers";

/**
 * Compares response-time DISTRIBUTIONS of invalid-credential scenarios.
 * We do not claim identical times (DB, load and network vary); we assert the
 * medians are within a tolerance and that every case is above the floor.
 */
const STRONG = "violet harbor tractor ninety";
const N = 15;

let login: typeof import("@/app/api/auth/login/route");
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;

beforeAll(async () => {
  await startDb();
  const reg = await import("@/app/api/auth/register/route");
  const ver = await import("@/app/api/auth/otp/verify/route");
  const { sentOtps } = await import("./helpers");
  await reg.POST(jsonReq("/api/auth/register", {
    fullName: "Timing", username: "timing_user", contactType: "email", email: "t@example.com", password: STRONG,
    confirmPassword: STRONG, dateOfBirth: "1990-01-01", acceptTerms: true, acceptPrivacy: true, captchaToken: "ok",
  }), noParams);
  await new Promise((r) => setTimeout(r, 50));
  await ver.POST(jsonReq("/api/auth/otp/verify", { code: sentOtps.at(-1)!.code }), noParams);
  login = await import("@/app/api/auth/login/route");
}, 60_000);
afterAll(stopDb);

async function sample(identifier: string, password: string) {
  const times: number[] = [];
  const { __resetTestRateLimits } = await import("@/lib/rate-limit");
  for (let i = 0; i < N; i++) {
    jar.clear();
    __resetTestRateLimits();
    const t = performance.now();
    // Buckets are reset per sample so rate limiting doesn't interfere with measurement.
    const r = await login.POST(jsonReq("/api/auth/login", { identifier, password, captchaToken: "ok" }, `192.0.2.${i + 1}`), noParams);
    times.push(performance.now() - t);
    expect(r.status).toBe(401);
  }
  return times;
}

describe("timing-attack mitigation", () => {
  it("invalid-credential scenarios have comparable latency", async () => {
    const existingWrongPw = await sample("timing_user", "wrong password value");
    const missingUserRightPw = await sample("no_such_user", STRONG);
    const missingUserWrongPw = await sample("no_such_user_2", "wrong password value");
    const meds = [existingWrongPw, missingUserRightPw, missingUserWrongPw].map(median);
    const spread = Math.max(...meds) - Math.min(...meds);
    console.info("[timing] medians (ms):", meds.map((m) => m.toFixed(1)).join(", "), "spread:", spread.toFixed(1));
    for (const m of meds) expect(m).toBeGreaterThanOrEqual(440);
    expect(spread).toBeLessThan(Math.max(40, Math.min(...meds) * 0.1));
  }, 120_000);
});
