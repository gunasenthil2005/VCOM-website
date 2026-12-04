import { z } from "zod";
import { ApiError, authedRoute, ok, parseJson } from "@/lib/api/handler";
import { verifyPassword } from "@/lib/security/password";
import { verifyCaptcha } from "@/lib/security/captcha";
import { issueCode, startChallenge } from "@/lib/auth/challenge";
import { markReauth } from "@/lib/auth/session";
import { User, type UserDoc } from "@/models";
import { PASSWORD_MAX, captchaSchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";

const schema = z
  .object({
    password: z.string().min(1).max(PASSWORD_MAX),
    confirmText: z.literal("DELETE", { errorMap: () => ({ message: 'Type DELETE to confirm.' }) }),
    captchaToken: captchaSchema,
  })
  .strict();

/**
 * POST /api/account/delete — step 1 of deletion: password + explicit
 * confirmation + CAPTCHA. Starts an OTP challenge (purpose "delete"); the
 * deletion is only scheduled once that OTP is verified at /api/auth/otp/verify.
 */
export const POST = authedRoute(async ({ req, auth, ip }) => {
  const body = await parseJson(req, schema);
  if (!(await verifyCaptcha(body.captchaToken, ip, "delete"))) throw new ApiError("captcha", "Verification failed.");
  const user = await User.findById(auth.user._id).select("+passwordHash email phone emailVerified phoneVerified").lean<UserDoc & { passwordHash: string }>();
  if (!user || !(await verifyPassword(user.passwordHash, body.password))) {
    throw new ApiError("validation", "Your password is incorrect.", { password: "Incorrect password." });
  }
  await markReauth(auth.session._id);
  const destinations: { email?: string; phone?: string } = {};
  if (user.emailVerified && user.email) destinations.email = user.email;
  else if (user.phoneVerified && user.phone) destinations.phone = user.phone;
  const { challenge } = await startChallenge({ userId: user._id, purpose: "delete", destinations });
  const sent = await issueCode(challenge);
  if (!sent.ok) throw new ApiError("unavailable", "We couldn't send your code right now.");
  return ok({ next: "/auth/verify" });
}, { limit: "sensitive" });
