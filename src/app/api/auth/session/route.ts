import { ok, publicRoute } from "@/lib/api/handler";
import { getAuth } from "@/lib/auth/session";
import { SESSION_POLICY } from "@/lib/auth/session-policy";

export const runtime = "nodejs";

/** GET /api/auth/session — who am I + expiry info for the client-side warning. */
export const GET = publicRoute(async () => {
  const a = await getAuth();
  if (!a) return ok({ authenticated: false });
  const expiresAt = Math.min(new Date(a.session.idleExpiresAt).getTime(), new Date(a.session.absoluteExpiresAt).getTime());
  return ok({
    authenticated: true,
    user: { id: String(a.user._id), username: a.user.username, fullName: a.user.fullName, avatarUrl: a.user.avatarUrl ?? null, role: a.user.role },
    expiresAt: new Date(expiresAt).toISOString(),
    warnBeforeMs: SESSION_POLICY.warnBeforeMs,
  });
});
