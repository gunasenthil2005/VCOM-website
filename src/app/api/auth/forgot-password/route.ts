import { after } from "next/server";
import { ApiError, ok, parseJson, publicRoute } from "@/lib/api/handler";
import { forgotPasswordSchema } from "@/lib/validation/schemas";
import { classifyIdentifier } from "@/lib/validation/normalize";
import { rateLimitAll } from "@/lib/rate-limit";
import { verifyCaptcha } from "@/lib/security/captcha";
import { padToFloor } from "@/lib/security/timing";
import { issueCode, startChallenge } from "@/lib/auth/challenge";
import { RESET_GENERIC } from "@/lib/auth/messages";
import { User, type UserDoc } from "@/models";

export const runtime = "nodejs";

/**
 * POST /api/auth/forgot-password
 * Always returns the same generic response and always starts a challenge
 * (a non-deliverable decoy when no account matches), so neither the body,
 * the cookies nor the next screen reveal whether the account exists.
 */
export const POST = publicRoute(async ({ req, ip }) => {
  const startedAt = performance.now();
  const body = await parseJson(req, forgotPasswordSchema);
  const id = classifyIdentifier(body.identifier);

  const limit = await rateLimitAll([["forgot", ip ?? "unknown"], ["forgot", `id:${id?.value ?? body.identifier}`]]);
  if (!limit.allowed) throw new ApiError("rate_limited", "Too many requests. Please wait and try again.", undefined, limit.retryAfterSec);
  if (!(await verifyCaptcha(body.captchaToken, ip, "forgot"))) {
    throw new ApiError("captcha", "Verification failed. Please complete the challenge again.");
  }

  let user: UserDoc | null = null;
  if (id) {
    const filter =
      id.kind === "username" ? { usernameLower: id.value }
        : id.kind === "email" ? { email: id.value, emailVerified: true }
          : { phone: id.value, phoneVerified: true };
    user = await User.findOne({ ...filter, status: { $in: ["active", "deactivated", "pending_deletion"] } })
      .select("email phone emailVerified phoneVerified")
      .lean<UserDoc>();
  }

  // Deliver to the contact the user typed, or for a username to the primary verified contact.
  let destinations: { email?: string; phone?: string } = { email: "decoy@example.invalid" };
  if (user) {
    if (id?.kind === "phone" && user.phone) destinations = { phone: user.phone };
    else if (user.emailVerified && user.email) destinations = { email: user.email };
    else if (user.phoneVerified && user.phone) destinations = { phone: user.phone };
  }

  const { challenge } = await startChallenge({ userId: user?._id ?? null, purpose: "reset", destinations });
  after(() => issueCode(challenge).then(() => undefined));

  await padToFloor(startedAt);
  return ok({ next: "/auth/verify", message: RESET_GENERIC });
});
