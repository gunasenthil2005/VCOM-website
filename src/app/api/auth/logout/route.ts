import { ok, publicRoute } from "@/lib/api/handler";
import { getAuth, logSecurity, revokeAllSessions, revokeCurrentSession } from "@/lib/auth/session";
import { clearCookie, COOKIE } from "@/lib/auth/cookies";

export const runtime = "nodejs";

/** POST /api/auth/logout  body: { all?: boolean } — current device or every device. */
export const POST = publicRoute(async ({ req }) => {
  const auth = await getAuth();
  let all = false;
  try {
    all = Boolean(((await req.json()) as { all?: unknown })?.all === true);
  } catch {
    /* empty body = current device */
  }
  if (auth && all) {
    await revokeAllSessions(auth.user._id, "logout_all");
    await clearCookie(COOKIE.session);
    await logSecurity("logout_all", { userId: auth.user._id });
  } else {
    await revokeCurrentSession("logout");
    if (auth) await logSecurity("logout", { userId: auth.user._id });
  }
  return ok({ next: "/auth/login" });
});
