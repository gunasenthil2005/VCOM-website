import { ApiError, ok, publicRoute } from "@/lib/api/handler";
import { challengePublicState, loadPendingChallenge } from "@/lib/auth/challenge";

export const runtime = "nodejs";

/** GET /api/auth/otp/state — masked, non-sensitive state for the verification screen. */
export const GET = publicRoute(async () => {
  const ch = await loadPendingChallenge();
  if (!ch) throw new ApiError("otp_expired", "This verification has expired. Please start again.");
  const s = challengePublicState(ch);
  // Password reset never reveals which contact (or whether any) exists.
  if (s.purpose === "reset") s.options = s.options.map((o) => ({ ...o, masked: "" }));
  return ok(s);
});
