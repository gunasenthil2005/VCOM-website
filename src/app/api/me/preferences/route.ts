import { z } from "zod";
import { authedRoute, ok, parseJson } from "@/lib/api/handler";
import { logSecurity } from "@/lib/auth/session";
import { ipPrefix, userAgent } from "@/lib/security/request";
import { getMyProfile } from "@/services/profile";
import { Profile, UserPreferences } from "@/models";

export const runtime = "nodejs";

const schema = z
  .object({
    privacy: z.object({ isPrivate: z.boolean().optional(), showInterests: z.boolean().optional() }).strict().optional(),
    preferences: z
      .object({
        messagePermission: z.enum(["everyone", "following", "nobody"]).optional(),
        personalizedRecommendations: z.boolean().optional(),
        saveSearchHistory: z.boolean().optional(),
        notify: z
          .object({
            follows: z.boolean().optional(),
            likes: z.boolean().optional(),
            comments: z.boolean().optional(),
            messages: z.boolean().optional(),
            community: z.boolean().optional(),
          })
          .strict()
          .optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

/** PATCH /api/me/preferences — privacy, account and notification preferences (own account only). */
export const PATCH = authedRoute(async ({ req, auth, ip }) => {
  const body = await parseJson(req, schema);
  const userId = auth.user._id;

  const profileSet: Record<string, unknown> = {};
  if (body.privacy?.isPrivate !== undefined) profileSet.isPrivate = body.privacy.isPrivate;
  if (body.privacy?.showInterests !== undefined) profileSet.showInterests = body.privacy.showInterests;

  const prefSet: Record<string, unknown> = {};
  const p = body.preferences;
  if (p?.messagePermission !== undefined) prefSet.messagePermission = p.messagePermission;
  if (p?.personalizedRecommendations !== undefined) prefSet.personalizedRecommendations = p.personalizedRecommendations;
  if (p?.saveSearchHistory !== undefined) prefSet.saveSearchHistory = p.saveSearchHistory;
  for (const [k, v] of Object.entries(p?.notify ?? {})) if (v !== undefined) prefSet[`notify.${k}`] = v;

  if (Object.keys(profileSet).length) await Profile.updateOne({ userId }, { $set: profileSet, $setOnInsert: { userId } }, { upsert: true });
  if (Object.keys(prefSet).length) await UserPreferences.updateOne({ userId }, { $set: prefSet, $setOnInsert: { userId } }, { upsert: true });
  await logSecurity("preferences_updated", { userId, ipPrefix: ipPrefix(ip), userAgent: userAgent(req) });

  return ok(await getMyProfile(userId, auth.session._id));
}, { limit: "write" });
