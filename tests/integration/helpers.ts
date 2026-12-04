import { vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { NextRequest } from "next/server";

/**
 * Integration harness: real Mongoose models against an in-memory MongoDB,
 * real Argon2id, real route handlers. Only the cookie jar, CAPTCHA and outbound
 * delivery are replaced.
 */
export const jar = new Map<string, string>();
export const sentOtps: Array<{ to: string; code: string; purpose: string }> = [];

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n)! } : undefined),
    set: (n: string, v: string, o?: { maxAge?: number }) => (o?.maxAge === 0 ? jar.delete(n) : jar.set(n, v)),
  }),
}));
vi.mock("next/server", async (orig) => ({
  ...(await orig<typeof import("next/server")>()),
  after: (fn: () => unknown) => void Promise.resolve().then(fn),
}));
vi.mock("@/lib/security/captcha", () => ({ verifyCaptcha: async (t: string) => t === "ok" }));
vi.mock("@/lib/security/hibp", () => ({
  checkPwnedPassword: async (p: string) => ({ pwned: p.includes("pwned"), count: p.includes("pwned") ? 1 : 0, checked: true }),
}));
vi.mock("@/lib/delivery", () => ({
  sendOtp: async (_c: string, to: string, code: string, purpose: string) => void sentOtps.push({ to, code, purpose }),
  sendSecurityNotice: async () => {},
  sendWelcome: async () => {},
}));

let mem: MongoMemoryServer;
export async function startDb() {
  mem = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mem.getUri();
  const { connectDB } = await import("@/lib/mongodb/connect");
  await connectDB();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}
export async function stopDb() {
  await mongoose.disconnect();
  await mem?.stop();
}

export function jsonReq(path: string, body: unknown, ip = "203.0.113.7") {
  return new NextRequest(`http://localhost:3000${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip, "user-agent": "vitest" },
    body: JSON.stringify(body),
  });
}

export const noParams = { params: Promise.resolve({}) };
