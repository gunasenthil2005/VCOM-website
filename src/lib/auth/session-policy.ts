/**
 * Session policy (server-enforced). Pure so it can be unit-tested.
 *   standard:    idle 30 min, absolute 24 h
 *   rememberMe:  idle 7 days, absolute 7 days
 *   reauth window for sensitive operations: 10 min since last password/OTP proof
 */
export const SESSION_POLICY = {
  standard: { idleMs: 30 * 60 * 1000, absoluteMs: 24 * 60 * 60 * 1000 },
  remember: { idleMs: 7 * 24 * 60 * 60 * 1000, absoluteMs: 7 * 24 * 60 * 60 * 1000 },
  touchEveryMs: 60 * 1000, // write lastSeenAt at most once a minute
  reauthWindowMs: 10 * 60 * 1000,
  warnBeforeMs: 2 * 60 * 1000, // client shows expiry warning
} as const;

export function newSessionWindows(rememberMe: boolean, now = Date.now()) {
  const p = rememberMe ? SESSION_POLICY.remember : SESSION_POLICY.standard;
  return { idleExpiresAt: new Date(now + p.idleMs), absoluteExpiresAt: new Date(now + p.absoluteMs) };
}

export type SessionTimes = { idleExpiresAt: Date; absoluteExpiresAt: Date; revokedAt?: Date | null };

export function sessionState(s: SessionTimes, now = Date.now()): "active" | "idle_expired" | "absolute_expired" | "revoked" {
  if (s.revokedAt) return "revoked";
  if (s.absoluteExpiresAt.getTime() <= now) return "absolute_expired";
  if (s.idleExpiresAt.getTime() <= now) return "idle_expired";
  return "active";
}

/** Slide the idle window without ever exceeding the absolute limit. */
export function slideIdle(s: SessionTimes & { rememberMe?: boolean | null }, now = Date.now()): Date {
  const p = s.rememberMe ? SESSION_POLICY.remember : SESSION_POLICY.standard;
  return new Date(Math.min(now + p.idleMs, s.absoluteExpiresAt.getTime()));
}
