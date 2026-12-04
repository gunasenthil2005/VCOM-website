import { after } from "next/server";
import { ApiError, fail, ok, parseJson, publicRoute } from "@/lib/api/handler";
import { loginSchema } from "@/lib/validation/schemas";
import { classifyIdentifier } from "@/lib/validation/normalize";
import { rateLimitAll } from "@/lib/rate-limit";
import { verifyCaptcha } from "@/lib/security/captcha";
import { getDummyHash, verifyPassword } from "@/lib/security/password";
import { padToFloor } from "@/lib/security/timing";
import { ipPrefix, userAgent } from "@/lib/security/request";
import { issueCode, startChallenge } from "@/lib/auth/challenge";
import { logSecurity } from "@/lib/auth/session";
import { User, type UserDoc } from "@/models";

import { INVALID_CREDENTIALS } from "@/lib/auth/messages";

export const runtime = "nodejs";

const LOGIN_STATUSES = ["active", "deactivated", "pending_deletion"];

/**
 * POST /api/auth/login — step 1 (password). Never creates a session.
 *
 * Timing-attack mitigation:
 *  - unknown identifiers are verified against a precomputed dummy Argon2id
 *    hash, so every path performs exactly one Argon2id verification;
 *  - there is no early return between lookup and verification;
 *  - every credential failure returns the same status, body and headers;
 *  - all responses are padded to a minimum duration with small jitter;
 *  - logging and OTP delivery run after the response is sent (after()).
 */
export const POST = publicRoute(async ({ req, ip }) => {
  const startedAt = performance.now();
  const body = await parseJson(req, loginSchema);
  const id = classifyIdentifier(body.identifier);

  const limit = await rateLimitAll([
    ["loginIp", ip ?? "unknown"],
    ["loginAccount", id ? `${id.kind}:${id.value}` : `raw:${body.identifier}`],
  ]);
  if (!limit.allowed) {
    throw new ApiError("rate_limited", "Too many sign-in attempts. Please wait and try again.", undefined, limit.retryAfterSec);
  }
  if (!(await verifyCaptcha(body.captchaToken, ip, "login"))) {
    throw new ApiError("captcha", "Verification failed. Please complete the challenge again.");
  }

  let user: (UserDoc & { passwordHash: string }) | null = null;
  if (id) {
    const filter =
      id.kind === "username" ? { usernameLower: id.value }
        : id.kind === "email" ? { email: id.value, emailVerified: true }
          : { phone: id.value, phoneVerified: true };
    user = await User.findOne({ ...filter, status: { $in: LOGIN_STATUSES } })
      .select("+passwordHash email phone emailVerified phoneVerified status")
      .lean<UserDoc & { passwordHash: string }>();
  }

  const hashToCheck = user?.passwordHash ?? (await getDummyHash());
  const passwordOk = await verifyPassword(hashToCheck, body.password);
  const valid = passwordOk && user !== null;

  const meta = { ipPrefix: ipPrefix(ip), userAgent: userAgent(req) };

  if (!valid) {
    const uid = user?._id ?? null;
    after(() => logSecurity("login_failed", { userId: uid, ...meta }));
    await padToFloor(startedAt);
    return fail(new ApiError("invalid_credentials", INVALID_CREDENTIALS));
  }

  const destinations: { email?: string; phone?: string } = {};
  if (user!.emailVerified && user!.email) destinations.email = user!.email;
  if (user!.phoneVerified && user!.phone) destinations.phone = user!.phone;

  const { challenge, options } = await startChallenge({
    userId: user!._id, purpose: "login", destinations, rememberMe: body.rememberMe,
  });
  const autoSend = options.length === 1;
  if (autoSend) after(() => issueCode(challenge).then(() => undefined));
  after(() => logSecurity("login_password_ok", { userId: user!._id, ...meta }));

  await padToFloor(startedAt);
  return ok({ next: "/auth/verify", otpRequired: true, autoSent: autoSend, options });
});
