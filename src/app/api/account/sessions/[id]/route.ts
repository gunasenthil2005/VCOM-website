import { ApiError, authedRoute, ok } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { logSecurity } from "@/lib/auth/session";
import { Session } from "@/models";

export const runtime = "nodejs";

/** DELETE /api/account/sessions/:id — revoke one session. Ownership enforced in the filter. */
export const DELETE = authedRoute<{ id: string }>(async ({ auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  const r = await Session.updateOne(
    { _id: id, userId: auth.user._id, revokedAt: null },
    { revokedAt: new Date(), revokedReason: "user_revoked" },
  );
  if (r.modifiedCount !== 1) throw new ApiError("not_found", "Session not found.");
  await logSecurity("session_revoked", { userId: auth.user._id, meta: { sessionId: id } });
  return ok({ revoked: true });
});
