import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { jar, jsonReq, noParams, sentOtps, startDb, stopDb } from "./helpers";

const STRONG = "violet harbor tractor ninety";

let register: typeof import("@/app/api/auth/register/route");
let login: typeof import("@/app/api/auth/login/route");
let verify: typeof import("@/app/api/auth/otp/verify/route");
let forgot: typeof import("@/app/api/auth/forgot-password/route");
let reset: typeof import("@/app/api/auth/reset-password/route");

beforeAll(async () => {
  await startDb();
  register = await import("@/app/api/auth/register/route");
  login = await import("@/app/api/auth/login/route");
  verify = await import("@/app/api/auth/otp/verify/route");
  forgot = await import("@/app/api/auth/forgot-password/route");
  reset = await import("@/app/api/auth/reset-password/route");
}, 60_000);
afterAll(stopDb);
beforeEach(() => jar.clear());

const flush = () => new Promise((r) => setTimeout(r, 50));
let ipCounter = 10;
const freshIp = () => `198.51.100.${ipCounter++}`;

async function signUp(username: string, email: string, password = STRONG) {
  const res = await register.POST(jsonReq("/api/auth/register", {
    fullName: "Test User", username, contactType: "email", email, password, confirmPassword: password,
    dateOfBirth: "1995-04-01", acceptTerms: true, acceptPrivacy: true, captchaToken: "ok",
  }, freshIp()), noParams);
  return res;
}
async function verifyLatest(to: string) {
  await flush();
  const code = [...sentOtps].reverse().find((o) => o.to === to)!.code;
  return verify.POST(jsonReq("/api/auth/otp/verify", { code }), noParams);
}

describe("registration", () => {
  it("creates a pending account and activates it after OTP", async () => {
    const r = await signUp("asha_k", "asha@example.com");
    expect(r.status).toBe(201);
    const v = await verifyLatest("asha@example.com");
    expect((await v.json()).data.next).toBe("/interests");
    expect([...jar.keys()].some((k) => k.includes("session"))).toBe(true);
  });

  it("rejects a duplicate username case-insensitively", async () => {
    const r = await signUp("ASHA_K", "other@example.com");
    expect(r.status).toBe(409);
  });

  it("does not reveal that an email is already registered", async () => {
    const r = await signUp("someone_new", "asha@example.com");
    expect(r.status).toBe(201); // same response as a fresh sign-up
    const body = await r.json();
    expect(JSON.stringify(body)).not.toMatch(/already|exists|registered/i);
  });

  it("rejects a breached password", async () => {
    const r = await signUp("breach_user", "b@example.com", "this is a pwned passphrase");
    expect(r.status).toBe(422);
  });

  it("rejects a wrong captcha", async () => {
    const res = await register.POST(jsonReq("/api/auth/register", {
      fullName: "X", username: "cap_fail", contactType: "email", email: "c@example.com", password: STRONG,
      confirmPassword: STRONG, dateOfBirth: "1990-01-01", acceptTerms: true, acceptPrivacy: true, captchaToken: "bad",
    }, freshIp()), noParams);
    expect(res.status).toBe(400);
  });
});

describe("login", () => {
  const attempt = (identifier: string, password: string, ip = freshIp()) =>
    login.POST(jsonReq("/api/auth/login", { identifier, password, captchaToken: "ok" }, ip), noParams);

  it("returns the exact generic message for every invalid combination", async () => {
    const cases = [["asha_k", "wrong password here"], ["nobody_here", STRONG], ["nobody_here", "wrong password here"]];
    const bodies = [];
    for (const [id, pw] of cases) {
      const r = await attempt(id!, pw!);
      expect(r.status).toBe(401);
      bodies.push(await r.text());
    }
    expect(new Set(bodies).size).toBe(1);
    expect(JSON.parse(bodies[0]!).error.message).toBe("Check if username and password is correct.");
  });

  it("requires OTP before creating a session", async () => {
    const r = await attempt("asha_k", STRONG);
    expect(r.status).toBe(200);
    expect([...jar.keys()].some((k) => k.includes("session"))).toBe(false);
    const v = await verifyLatest("asha@example.com");
    expect(v.status).toBe(200);
    expect([...jar.keys()].some((k) => k.includes("session"))).toBe(true);
  });

  it("rejects OTP reuse and incorrect OTPs", async () => {
    await attempt("asha_k", STRONG);
    await flush();
    const code = [...sentOtps].reverse().find((o) => o.purpose === "login")!.code;
    const wrong = code === "000000" ? "111111" : "000000";
    expect((await verify.POST(jsonReq("/api/auth/otp/verify", { code: wrong }), noParams)).status).toBe(400);
    expect((await verify.POST(jsonReq("/api/auth/otp/verify", { code }), noParams)).status).toBe(200);
    expect((await verify.POST(jsonReq("/api/auth/otp/verify", { code }), noParams)).status).toBe(400);
  });

  it("rate-limits repeated attempts on one account with 429 + Retry-After", async () => {
    let last: Response | null = null;
    for (let i = 0; i < 7; i++) last = await attempt("asha_k", "wrong password here");
    expect(last!.status).toBe(429);
    expect(last!.headers.get("retry-after")).toBeTruthy();
  });

  it("rejects NoSQL operator injection in the identifier", async () => {
    const r = await login.POST(jsonReq("/api/auth/login", { identifier: { $ne: null }, password: "x", captchaToken: "ok" }), noParams);
    expect(r.status).toBe(422);
  });
});

describe("password reset", () => {
  it("is generic, prevents history reuse, revokes sessions and does not sign in", async () => {
    const g1 = await (await forgot.POST(jsonReq("/api/auth/forgot-password", { identifier: "asha@example.com", captchaToken: "ok" }, freshIp()), noParams)).json();
    jar.clear();
    const g2 = await (await forgot.POST(jsonReq("/api/auth/forgot-password", { identifier: "ghost@example.com", captchaToken: "ok" }, freshIp()), noParams)).json();
    expect(g1).toEqual(g2);

    jar.clear();
    await forgot.POST(jsonReq("/api/auth/forgot-password", { identifier: "asha@example.com", captchaToken: "ok" }, freshIp()), noParams);
    await verifyLatest("asha@example.com");
    const reused = await reset.POST(jsonReq("/api/auth/reset-password", { password: STRONG, confirmPassword: STRONG }), noParams);
    expect(reused.status).toBe(422); // previous password

    const next = "amber canyon pilot seventeen";
    const ok = await reset.POST(jsonReq("/api/auth/reset-password", { password: next, confirmPassword: next }), noParams);
    expect(ok.status).toBe(200);
    expect([...jar.keys()].some((k) => k.includes("session"))).toBe(false);
  });
});
