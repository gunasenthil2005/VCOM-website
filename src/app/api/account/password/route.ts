import { after } from "next/server";
import { ApiError, authedRoute, ok, parseJson } from "@/lib/api/handler";
import { changePasswordSchema } from "@/lib/validation/schemas";
import { checkNewPassword, hashPassword, recordPasswordHistory, verifyPassword } from "@/lib/security/password";
import { logSecurity, markReauth, revokeAllSessions } from "@/lib/auth/session";
import { sendSecurityNotice } from "@/lib/delivery";
import { Notification, User, type UserDoc } from "@/models";

export const runtime = "nodejs";

/**
 * POST /api/account/password — change password (current password required).
 * Signs out every OTHER device; the current session stays.
 */
export const POST = authedRoute(async ({ req, auth }) => {
  const body = await parseJson(req, changePasswordSchema);
  const user = await User.findById(auth.user._id).select("+passwordHash username fullName email phone emailVerified phoneVerified").lean<UserDoc & { passwordHash: string }>();
  if (!user || !(await verifyPassword(user.passwordHash, body.currentPassword))) {
    throw new ApiError("validation", "Your current password is incorrect.", { currentPassword: "Incorrect password." });
  }
  const issue = await checkNewPassword(body.password, { context: [user.username, user.fullName], userId: user._id });
  if (issue) throw new ApiError("validation", issue.message, { password: issue.message });

  const passwordHash = await hashPassword(body.password);
  await User.updateOne({ _id: user._id }, { passwordHash, passwordChangedAt: new Date() });
  await recordPasswordHistory(user._id, passwordHash);
  const others = await revokeAllSessions(user._id, "password_changed", auth.session._id);
  await markReauth(auth.session._id);
  await logSecurity("password_changed", { userId: user._id });
  await Notification.create({ userId: user._id, type: "password_changed", text: "Your password was changed." });
  after(() => {
    const ch = user.emailVerified && user.email ? "email" : user.phoneVerified ? "phone" : null;
    if (ch) {
      return sendSecurityNotice(ch, ch === "email" ? user.email! : user.phone!, "Your VCOM password was changed",
        "Your VCOM password was just changed. If this wasn't you, reset it now.").catch(() => {});
    }
  });
  return ok({ changed: true, otherSessionsRevoked: others });
}, { limit: "sensitive" });
