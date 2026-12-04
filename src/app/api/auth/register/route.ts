import { after } from "next/server";
import { ApiError, limitOrThrow, ok, parseJson, publicRoute } from "@/lib/api/handler";
import { registerSchema } from "@/lib/validation/schemas";
import { normalizeEmail, normalizePhone, normalizeUsername } from "@/lib/validation/normalize";
import { verifyCaptcha } from "@/lib/security/captcha";
import { checkNewPassword, hashPassword } from "@/lib/security/password";
import { ipPrefix, userAgent } from "@/lib/security/request";
import { startChallenge, issueCode } from "@/lib/auth/challenge";
import { logSecurity } from "@/lib/auth/session";
import { sendSecurityNotice } from "@/lib/delivery";
import { CHALLENGE_TTL_MS } from "@/lib/security/otp-core";
import { User } from "@/models";

export const runtime = "nodejs";

/**
 * POST /api/auth/register
 * Creates a PENDING account (auto-expires in 15 min) and sends a registration
 * OTP. If the email/phone already belongs to a verified account we do NOT say
 * so: the response is identical, no account is created, and the real owner is
 * notified instead.
 */
export const POST = publicRoute(async ({ req, ip }) => {
  await limitOrThrow("register", ip ?? "unknown");
  const body = await parseJson(req, registerSchema);
  if (!(await verifyCaptcha(body.captchaToken, ip, "register"))) {
    throw new ApiError("captcha", "Verification failed. Please complete the challenge again.");
  }

  const usernameLower = normalizeUsername(body.username);
  const channel = body.contactType;
  const contact = channel === "email" ? normalizeEmail(body.email!) : normalizePhone(body.phone!)!;

  if (await User.exists({ usernameLower })) {
    throw new ApiError("conflict", "That username is taken.", { username: "That username is taken." });
  }

  const issue = await checkNewPassword(body.password, {
    context: [body.username, body.fullName, channel === "email" ? contact.split("@")[0]! : ""],
  });
  if (issue) throw new ApiError("validation", issue.message, { password: issue.message });

  // Always hash (even on the decoy path) so both paths cost the same.
  const passwordHash = await hashPassword(body.password);
  const meta = { ipPrefix: ipPrefix(ip), userAgent: userAgent(req) };

  const ownerFilter = channel === "email" ? { email: contact, emailVerified: true } : { phone: contact, phoneVerified: true };
  const owner = await User.findOne({ ...ownerFilter, status: { $ne: "pending" } }).select("_id").lean();

  let userId = null;
  if (!owner) {
    try {
      const u = await User.create({
        username: body.username.trim(),
        usernameLower,
        fullName: body.fullName,
        ...(channel === "email" ? { email: contact } : { phone: contact }),
        passwordHash,
        dateOfBirth: new Date(`${body.dateOfBirth}T00:00:00Z`),
        status: "pending",
        pendingExpiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
        termsAcceptedAt: new Date(),
        privacyAcceptedAt: new Date(),
      });
      userId = u._id;
    } catch (e) {
      if ((e as { code?: number }).code === 11000) {
        // Lost a race for the same username.
        throw new ApiError("conflict", "That username is taken.", { username: "That username is taken." });
      }
      throw e;
    }
    await logSecurity("register_started", { userId, ...meta });
  } else {
    await logSecurity("registration_existing_contact", { userId: owner._id, ...meta });
    after(() =>
      sendSecurityNotice(channel, contact, "Someone tried to create a VCOM account with your contact",
        "Someone tried to sign up for VCOM using this address. You already have an account — if that was you, sign in or reset your password.").catch(() => {}),
    );
  }

  const { challenge, options } = await startChallenge({ userId, purpose: "register", destinations: { [channel]: contact } });
  const sent = await issueCode(challenge, channel);
  if (!sent.ok && sent.reason === "delivery") {
    throw new ApiError("unavailable", "We couldn't send your code right now. Please try again shortly.");
  }
  return ok({ next: "/auth/verify", channel, masked: options[0]?.masked ?? "" }, { status: 201 });
});
