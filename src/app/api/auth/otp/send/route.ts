import { ApiError, ok, parseJson, publicRoute } from "@/lib/api/handler";
import { otpSendSchema } from "@/lib/validation/schemas";
import { rateLimitAll } from "@/lib/rate-limit";
import { verifyCaptcha } from "@/lib/security/captcha";
import { issueCode, loadPendingChallenge } from "@/lib/auth/challenge";

export const runtime = "nodejs";

/**
 * POST /api/auth/otp/send — first send (when the user picks a channel) or resend.
 * Cooldown 60 s, max 5 sends per challenge, plus per-challenge and per-IP
 * token buckets (anti OTP-flooding). From the 3rd send a CAPTCHA is required.
 */
export const POST = publicRoute(async ({ req, ip }) => {
  const body = await parseJson(req, otpSendSchema);
  const ch = await loadPendingChallenge();
  if (!ch) throw new ApiError("otp_expired", "This verification has expired. Please start again.");

  const limit = await rateLimitAll([["otpSend", String(ch._id)], ["otpSendIp", ip ?? "unknown"]]);
  if (!limit.allowed) throw new ApiError("rate_limited", "Too many codes requested. Please wait.", undefined, limit.retryAfterSec);

  if (ch.sendCount >= 2 && !(await verifyCaptcha(body.captchaToken, ip, "otp_resend"))) {
    throw new ApiError("captcha", "Please complete the verification challenge to get another code.");
  }

  const r = await issueCode(ch, body.channel);
  if (!r.ok) {
    if (r.reason === "cooldown") throw new ApiError("rate_limited", "Please wait before requesting another code.", undefined, r.retryAfterSec);
    if (r.reason === "limit") throw new ApiError("rate_limited", "You've requested too many codes. Please start again later.");
    if (r.reason === "channel") throw new ApiError("bad_request", "That delivery method isn't available.");
    throw new ApiError("unavailable", "We couldn't send your code right now. Please try again shortly.");
  }
  return ok({
    masked: ch.purpose === "reset" ? null : r.masked,
    codeExpiresAt: r.codeExpiresAt.toISOString(),
    resendAvailableAt: r.resendAvailableAt.toISOString(),
  });
});
