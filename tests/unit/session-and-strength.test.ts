import { describe, expect, it } from "vitest";
import { newSessionWindows, sessionState, slideIdle, SESSION_POLICY } from "../../src/lib/auth/session-policy";
import { estimateStrength } from "../../src/lib/security/password-strength";
import { padToFloor } from "../../src/lib/security/timing";

describe("session policy", () => {
  it("standard: 30 min idle, 24 h absolute", () => {
    const w = newSessionWindows(false, 0);
    expect(w.idleExpiresAt.getTime()).toBe(30 * 60 * 1000);
    expect(w.absoluteExpiresAt.getTime()).toBe(24 * 3600 * 1000);
  });
  it("remember me: 7 days", () => {
    expect(newSessionWindows(true, 0).absoluteExpiresAt.getTime()).toBe(7 * 24 * 3600 * 1000);
  });
  it("expires on idle, absolute and revocation", () => {
    const w = newSessionWindows(false, 0);
    expect(sessionState(w, 1000)).toBe("active");
    expect(sessionState(w, 31 * 60 * 1000)).toBe("idle_expired");
    expect(sessionState({ ...w, idleExpiresAt: new Date(9e15) }, 25 * 3600 * 1000)).toBe("absolute_expired");
    expect(sessionState({ ...w, revokedAt: new Date() }, 0)).toBe("revoked");
  });
  it("sliding idle never exceeds the absolute limit", () => {
    const w = newSessionWindows(false, 0);
    const near = w.absoluteExpiresAt.getTime() - 60_000;
    expect(slideIdle(w, near).getTime()).toBe(w.absoluteExpiresAt.getTime());
    expect(slideIdle(w, 0).getTime()).toBe(SESSION_POLICY.standard.idleMs);
  });
});

describe("password strength", () => {
  it("rates common passwords very weak", () => {
    expect(estimateStrength("password123").score).toBeLessThan(2);
    expect(estimateStrength("qwerty123456").score).toBeLessThan(2);
  });
  it("rates long passphrases strong without forcing symbols", () => {
    expect(estimateStrength("violet harbor tractor ninety").score).toBeGreaterThanOrEqual(3);
  });
  it("penalises personal context", () => {
    const a = estimateStrength("priyadarshini-garden-77");
    const b = estimateStrength("priyadarshini-garden-77", ["Priyadarshini"]);
    expect(b.score).toBeLessThanOrEqual(a.score);
    expect(b.feedback.join(" ")).toMatch(/name/);
  });
});

describe("timing floor", () => {
  it("pads fast responses up to the floor without blocking the event loop", async () => {
    const start = performance.now();
    let ticks = 0;
    const iv = setInterval(() => ticks++, 10);
    await padToFloor(start, 120, 1);
    clearInterval(iv);
    expect(performance.now() - start).toBeGreaterThanOrEqual(118);
    expect(ticks).toBeGreaterThan(5); // event loop kept running
  });
});
