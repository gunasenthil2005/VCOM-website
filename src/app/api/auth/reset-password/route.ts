import { after } from "next/server";
import { ApiError, ok, parseJson, publicRoute } from "@/lib/api/handler";
import { resetPasswordSchema } from "@/lib/validation/schemas";
import { COOKIE, clearCookie, readCookie } from "@/lib/auth/cookies";
import { logSecurity, revokeAllSessions } from "@/lib/auth/session";
import { checkNewPassword, hashPassword, recordPasswordHistory } from "@/lib/security/password";
import { sha256 } from "@/lib/security/crypto";
import { ipPrefix, userAgent } from "@/lib/security/request";
import { sendSecurityNotice } from "@/lib/delivery";
import { Notification, PasswordReset, User, type UserDoc } from "@/models";

export const runtime = "nodejs";

/**
 * POST /api/auth/reset-password — requires the single-use reset authorization
 * cookie created after OTP verification. Does NOT sign the user in.
 */
export const POST = publicRoute(async ({ req, ip }) => {
  const token = await readCookie(COOKIE.reset);
  const auth = token
    ? await PasswordReset.findOne({ tokenHash: sha256(token), usedAt: null, expiresAt: { $gt: new Date() } }).lean()
    : null;
  if (!auth) throw new ApiError("otp_expired", "This reset link has expired. Please start again.");

  const body = await parseJson(req, resetPasswordSchema);
  const user = await User.findById(auth.userId).select("username fullName email phone emailVerified phoneVerified").lean<UserDoc>();
  if (!user) throw new ApiError("otp_expired", "This reset link has expired. Please start again.");

  const issue = await checkNewPassword(body.password, { context: [user.username, user.fullName], userId: user._id });
  if (issue) throw new ApiError("validation", issue.message, { password: issue.message });

  // Single use: claim the authorization atomically before changing anything.
  const claim = await PasswordReset.updateOne({ _id: auth._id, usedAt: null }, { usedAt: new Date() });
  if (claim.modifiedCount !== 1) throw new ApiError("otp_expired", "This reset link was already used.");

  const passwordHash = await hashPassword(body.password);
  await User.updateOne({ _id: user._id }, { passwordHash, passwordChangedAt: new Date() });
  await recordPasswordHistory(user._id, passwordHash);
  await revokeAllSessions(user._id, "password_reset");
  await clearCookie(COOKIE.reset);

  const meta = { ipPrefix: ipPrefix(ip), userAgent: userAgent(req) };
  await logSecurity("password_reset", { userId: user._id, ...meta });
  await Notification.create({ userId: user._id, type: "password_changed", text: "Your password was reset and all devices were signed out." });
  after(async () => {
    const ch = user.emailVerified && user.email ? "email" : user.phoneVerified && user.phone ? "phone" : null;
    if (ch) {
      await sendSecurityNotice(ch, ch === "email" ? user.email! : user.phone!, "Your VCOM password was changed",
        "Your VCOM password was just reset and every device was signed out. If this wasn't you, reset it again immediately.").catch(() => {});
    }
  });
  return ok({ next: "/auth/login?reset=1" });
});
