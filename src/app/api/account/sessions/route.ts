import { authedRoute, ok } from "@/lib/api/handler";
import { Session, SecurityLog } from "@/models";

export const runtime = "nodejs";

/** GET /api/account/sessions — active sessions + recent security activity (own account only). */
export const GET = authedRoute(async ({ auth }) => {
  const now = new Date();
  const [sessions, activity] = await Promise.all([
    Session.find({ userId: auth.user._id, revokedAt: null, absoluteExpiresAt: { $gt: now }, idleExpiresAt: { $gt: now } })
      .sort({ lastSeenAt: -1 }).limit(50).lean(),
    SecurityLog.find({ userId: auth.user._id }).sort({ createdAt: -1 }).limit(30).select("event ipPrefix createdAt userAgent").lean(),
  ]);
  return ok({
    sessions: sessions.map((s) => ({
      id: String(s._id),
      current: String(s._id) === String(auth.session._id),
      device: s.device ?? null,
      ipPrefix: s.ipPrefix,
      createdAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      rememberMe: s.rememberMe,
    })),
    activity: activity.map((a) => ({ event: a.event, ipPrefix: a.ipPrefix, at: a.createdAt })),
  });
});
