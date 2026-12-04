import { z } from "zod";
import { ApiError, authedRoute, ok, parseJson } from "@/lib/api/handler";
import { usernameSchema } from "@/lib/validation/schemas";
import { normalizeUsername } from "@/lib/validation/normalize";
import { logSecurity } from "@/lib/auth/session";
import { ipPrefix, userAgent } from "@/lib/security/request";
import { getMyProfile } from "@/services/profile";
import { Profile, User } from "@/models";

export const runtime = "nodejs";

/** GET /api/me — the signed-in user's own profile, counts, sessions and activity. */
export const GET = authedRoute(async ({ auth }) => {
  const me = await getMyProfile(auth.user._id, auth.session._id);
  if (!me) throw new ApiError("not_found", "Account not found.");
  return ok(me);
});

const editSchema = z
  .object({
    fullName: z.string().trim().min(1, "Enter your name.").max(80).optional(),
    username: usernameSchema.optional(),
    bio: z.string().trim().max(300, "Keep your bio under 300 characters.").optional(),
  })
  .strict();

/**
 * PATCH /api/me — edit display name, username (public profile ID) and bio.
 * Updates the existing documents in place: the internal user _id never changes
 * and no new user record is created. Username uniqueness is enforced by the
 * unique index on usernameLower (case-insensitive), so a race can't create a
 * duplicate.
 */
export const PATCH = authedRoute(async ({ req, auth, ip }) => {
  const body = await parseJson(req, editSchema);
  const userId = auth.user._id;
  const meta = { ipPrefix: ipPrefix(ip), userAgent: userAgent(req) };
  const userSet: Record<string, unknown> = {};
  const profileSet: Record<string, unknown> = {};

  if (body.fullName !== undefined) {
    userSet.fullName = body.fullName;
    profileSet.displayName = body.fullName;
  }
  if (body.bio !== undefined) profileSet.bio = body.bio;

  let usernameChanged = false;
  if (body.username !== undefined) {
    const lower = normalizeUsername(body.username);
    const current = await User.findById(userId).select("usernameLower").lean();
    if (current?.usernameLower !== lower) {
      if (await User.exists({ usernameLower: lower, _id: { $ne: userId } })) {
        throw new ApiError("conflict", "That username is taken.", { username: "That username is taken." });
      }
      usernameChanged = true;
    }
    userSet.username = body.username.trim();
    userSet.usernameLower = lower;
  }

  try {
    if (Object.keys(userSet).length) await User.updateOne({ _id: userId }, { $set: userSet });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) {
      throw new ApiError("conflict", "That username is taken.", { username: "That username is taken." });
    }
    throw e;
  }
  if (Object.keys(profileSet).length) {
    await Profile.updateOne({ userId }, { $set: profileSet, $setOnInsert: { userId } }, { upsert: true });
  }
  if (usernameChanged) await logSecurity("username_changed", { userId, ...meta });
  if (body.fullName !== undefined || body.bio !== undefined) await logSecurity("profile_updated", { userId, ...meta });

  const me = await getMyProfile(userId, auth.session._id);
  return ok(me);
}, { limit: "write" });
