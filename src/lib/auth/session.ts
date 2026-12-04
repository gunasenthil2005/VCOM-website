import "server-only";
import { cache } from "react";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/mongodb/connect";
import { Session, User, SecurityLog, SECURITY_EVENTS, type SessionDoc, type UserDoc } from "@/models";
import { randomToken, sha256 } from "@/lib/security/crypto";
import { parseDevice } from "@/lib/security/request";
import { COOKIE, clearCookie, readCookie, setSecureCookie } from "./cookies";
import { newSessionWindows, sessionState, slideIdle, SESSION_POLICY } from "./session-policy";

/**
 * Server-side sessions. The browser holds only an opaque 256-bit random token in
 * an HttpOnly, Secure, SameSite=Lax cookie. MongoDB stores SHA-256(token), so a
 * database leak does not yield usable session cookies. A NEW token is issued on
 * every authentication (prevents session fixation).
 */

export type AuthContext = {
  session: SessionDoc;
  user: Pick<UserDoc, "_id" | "username" | "fullName" | "role" | "status" | "email" | "phone" | "emailVerified" | "phoneVerified" | "avatarUrl">;
};

export async function createSession(
  userId: Types.ObjectId,
  opts: { rememberMe: boolean; ipPrefix: string | null; userAgent: string | null },
) {
  await connectDB();
  // Discard any existing session cookie for this browser (rotation).
  const existing = await readCookie(COOKIE.session);
  if (existing) await Session.updateOne({ tokenHash: sha256(existing) }, { revokedAt: new Date(), revokedReason: "rotated" });

  const token = randomToken(32);
  const windows = newSessionWindows(opts.rememberMe);
  const doc = await Session.create({
    tokenHash: sha256(token),
    userId,
    rememberMe: opts.rememberMe,
    ...windows,
    ipPrefix: opts.ipPrefix,
    userAgent: opts.userAgent,
    device: parseDevice(opts.userAgent),
  });
  await setSecureCookie(COOKIE.session, token, {
    // Non-remembered sessions are browser-session cookies; the server still enforces 24 h.
    maxAgeSec: opts.rememberMe ? Math.floor((windows.absoluteExpiresAt.getTime() - Date.now()) / 1000) : undefined,
  });
  return doc;
}

/** Resolve the current session (memoized per request). Returns null if absent/expired/revoked. */
export const getAuth = cache(async (): Promise<AuthContext | null> => {
  const token = await readCookie(COOKIE.session);
  if (!token || token.length > 100) return null;
  await connectDB();
  const session = await Session.findOne({ tokenHash: sha256(token) }).lean<SessionDoc>();
  if (!session) return null;
  const now = Date.now();
  if (sessionState(session, now) !== "active") return null;

  const user = await User.findById(session.userId)
    .select("username fullName role status email phone emailVerified phoneVerified avatarUrl")
    .lean<AuthContext["user"]>();
  if (!user || !["active", "pending_deletion"].includes(user.status)) return null;

  if (now - session.lastSeenAt.getTime() > SESSION_POLICY.touchEveryMs) {
    const idleExpiresAt = slideIdle(session, now);
    await Session.updateOne({ _id: session._id }, { lastSeenAt: new Date(now), idleExpiresAt });
    session.idleExpiresAt = idleExpiresAt;
  }
  return { session, user };
});

export async function requireAuth(): Promise<AuthContext> {
  const a = await getAuth();
  if (!a) throw new AuthError();
  return a;
}

export class AuthError extends Error {
  constructor(public code: "unauthenticated" | "reauth_required" = "unauthenticated") {
    super(code);
  }
}

/** Sensitive operations need a password/OTP proof within the last 10 minutes. */
export function hasRecentReauth(session: SessionDoc): boolean {
  return Date.now() - new Date(session.reauthAt).getTime() < SESSION_POLICY.reauthWindowMs;
}

export async function markReauth(sessionId: Types.ObjectId) {
  await Session.updateOne({ _id: sessionId }, { reauthAt: new Date() });
}

export async function revokeCurrentSession(reason = "logout") {
  const token = await readCookie(COOKIE.session);
  if (token) {
    await connectDB();
    await Session.updateOne({ tokenHash: sha256(token) }, { revokedAt: new Date(), revokedReason: reason });
  }
  await clearCookie(COOKIE.session);
}

export async function revokeAllSessions(userId: Types.ObjectId, reason: string, exceptSessionId?: Types.ObjectId) {
  await connectDB();
  const filter: Record<string, unknown> = { userId, revokedAt: null };
  if (exceptSessionId) filter._id = { $ne: exceptSessionId };
  const r = await Session.updateMany(filter, { revokedAt: new Date(), revokedReason: reason });
  return r.modifiedCount;
}

export async function logSecurity(
  event: (typeof SECURITY_EVENTS)[number],
  data: { userId?: Types.ObjectId | null; ipPrefix?: string | null; userAgent?: string | null; meta?: Record<string, unknown> },
) {
  try {
    await SecurityLog.create({ event, userId: data.userId ?? null, ipPrefix: data.ipPrefix ?? null, userAgent: data.userAgent ?? null, meta: data.meta ?? null });
  } catch (e) {
    console.error("[vcom] security log write failed", (e as Error).message);
  }
}
