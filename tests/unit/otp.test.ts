import { describe, expect, it } from "vitest";
import { checkOtp, generateOtp, otpHmac, resendWaitMs, OTP_RESEND_COOLDOWN_MS } from "../../src/lib/security/otp-core";
import { numericCode, safeEqual, randomToken, sha256 } from "../../src/lib/security/crypto";

const SECRET = "unit-test-secret-unit-test-secret-000";
const base = (over: Partial<Parameters<typeof checkOtp>[0]> = {}) => {
  const code = "123456";
  return {
    secret: SECRET,
    challengeId: "c1",
    purpose: "login",
    submitted: code,
    storedHmac: otpHmac(SECRET, "c1", "login", code),
    codeExpiresAt: new Date(Date.now() + 60_000),
    attempts: 0,
    maxAttempts: 5,
    consumedAt: null,
    ...over,
  };
};

describe("OTP generation", () => {
  it("produces 6 numeric digits", () => {
    for (let i = 0; i < 200; i++) expect(generateOtp()).toMatch(/^\d{6}$/);
  });
  it("is roughly uniform per digit (CSPRNG, no modulo bias)", () => {
    const counts = new Array(10).fill(0);
    for (let i = 0; i < 5000; i++) for (const d of numericCode(6)) counts[Number(d)]++;
    for (const c of counts) expect(c).toBeGreaterThan(2600); // expected 3000
  });
});

describe("OTP verification", () => {
  it("accepts the correct code", () => expect(checkOtp(base())).toBe("ok"));
  it("rejects an incorrect code", () => expect(checkOtp(base({ submitted: "000000" }))).toBe("invalid"));
  it("rejects an expired code", () => expect(checkOtp(base({ codeExpiresAt: new Date(Date.now() - 1) }))).toBe("expired"));
  it("rejects reuse after consumption", () => expect(checkOtp(base({ consumedAt: new Date() }))).toBe("consumed"));
  it("locks after max attempts", () => expect(checkOtp(base({ attempts: 5 }))).toBe("locked"));
  it("binds the code to its purpose", () => expect(checkOtp(base({ purpose: "reset" }))).toBe("invalid"));
  it("binds the code to its challenge", () => expect(checkOtp(base({ challengeId: "c2" }))).toBe("invalid"));
  it("never stores the plaintext code", () => {
    const h = otpHmac(SECRET, "c1", "login", "123456");
    expect(h).not.toContain("123456");
    expect(h).toMatch(/^[a-f0-9]{64}$/);
  });
  it("enforces resend cooldown", () => {
    const now = new Date();
    expect(resendWaitMs(now, now)).toBe(OTP_RESEND_COOLDOWN_MS);
    expect(resendWaitMs(new Date(now.getTime() - OTP_RESEND_COOLDOWN_MS), now)).toBe(0);
    expect(resendWaitMs(null)).toBe(0);
  });
});

describe("crypto helpers", () => {
  it("safeEqual compares correctly, including different lengths", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
  it("randomToken is 256-bit and unique", () => {
    const a = randomToken();
    expect(a.length).toBe(43);
    expect(randomToken()).not.toBe(a);
  });
  it("sha256 is deterministic hex", () => expect(sha256("x")).toMatch(/^[a-f0-9]{64}$/));
});
