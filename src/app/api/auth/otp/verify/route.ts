import { ApiError, ok, parseJson, publicRoute } from "@/lib/api/handler";
import { otpVerifySchema } from "@/lib/validation/schemas";
import { rateLimitAll } from "@/lib/rate-limit";
import { loadPendingChallenge, verifyCode } from "@/lib/auth/challenge";
import { COOKIE, setSecureCookie } from "@/lib/auth/cookies";
import { logSecurity, revokeCurrentSession } from "@/lib/auth/session";
import { randomToken, sha256 } from "@/lib/security/crypto";
import { ipPrefix, userAgent } from "@/lib/security/request";
import { activateRegistration, completeLogin, scheduleDeletion } from "@/services/accounts";
import { PasswordReset } from "@/models";
import { INVALID_CREDENTIALS } from "@/lib/auth/messages";

export const runtime = "nodejs";

const RESET_AUTH_TTL_MS = 10 * 60 * 1000;

/** POST /api/auth/otp/verify — completes register / login / reset / delete. */
export const POST = publicRoute(async ({ req, ip }) => {
  const { code } = await parseJson(req, otpVerifySchema);
  const ch = await loadPendingChallenge();
  if (!ch) throw new ApiError("otp_expired", "This verification has expired. Please start again.");

  const limit = await rateLimitAll([["otpVerify", String(ch._id)], ["otpVerify", `ip:${ip ?? "unknown"}`]]);
  if (!limit.allowed) throw new ApiError("rate_limited", "Too many attempts. Please wait.", undefined, limit.retryAfterSec);

  const meta = { ipPrefix: ipPrefix(ip), userAgent: userAgent(req) };
  const result = await verifyCode(ch, code);

  if (result !== "ok") {
    if (result === "locked" || ch.attempts + 1 >= ch.maxAttempts) {
      if (ch.userId) await logSecurity("otp_locked", { userId: ch.userId, ...meta });
      throw new ApiError("otp_locked", "Too many incorrect codes. Please request a new code.");
    }
    if (ch.userId) await logSecurity("otp_failed", { userId: ch.userId, ...meta, meta: { purpose: ch.purpose } });
    if (result === "expired") throw new ApiError("otp_expired", "That code has expired. Request a new one.");
    if (result === "consumed") throw new ApiError("otp_expired", "This code was already used. Please start again.");
    if (result === "no_code") throw new ApiError("otp_invalid", "Request a code first.");
    throw new ApiError("otp_invalid", "That code isn't right. Check it and try again.", { code: "Incorrect code." });
  }

  const userId = ch.userId!;
  switch (ch.purpose) {
    case "register": {
      const u = await activateRegistration(userId, (ch.channel ?? "email") as "email" | "phone", meta);
      if (!u) throw new ApiError("conflict", "We couldn't finish creating this account. Please sign in or start again.");
      // New accounts pick interests first (Spectra onboarding).
      return ok({ next: "/interests" });
    }
    case "login": {
      const r = await completeLogin(userId, !!ch.rememberMe, meta);
      if (!r) throw new ApiError("invalid_credentials", INVALID_CREDENTIALS);
      // Spectra home; it sends people without saved interests to /interests itself.
      return ok({ next: "/home" });
    }
    case "reset": {
      const token = randomToken(32);
      await PasswordReset.create({ tokenHash: sha256(token), userId, expiresAt: new Date(Date.now() + RESET_AUTH_TTL_MS) });
      await setSecureCookie(COOKIE.reset, token, { maxAgeSec: RESET_AUTH_TTL_MS / 1000 });
      return ok({ next: "/auth/reset-password" });
    }
    case "delete": {
      const when = await scheduleDeletion(userId, meta);
      await revokeCurrentSession("account_deletion");
      return ok({ next: `/auth/deleted?until=${encodeURIComponent(when.toISOString())}` });
    }
    default:
      return ok({ next: "/settings/security" });
  }
});
