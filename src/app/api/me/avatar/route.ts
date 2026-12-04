import { ApiError, authedRoute, ok } from "@/lib/api/handler";
import { logSecurity } from "@/lib/auth/session";
import { ipPrefix, userAgent } from "@/lib/security/request";
import { deleteProfileImage, getMeSummary } from "@/services/profile";
import { Profile, ProfileImage, User } from "@/models";

export const runtime = "nodejs";

const MAX_BYTES = 1024 * 1024; // the browser resizes to <= 512 px first, so this is generous

/** Detect the real type from the file signature (magic bytes), never from the client's claim. */
function sniffImage(buf: Buffer): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.length > 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return null;
}

/**
 * PUT /api/me/avatar — body is the raw image (JPEG, PNG or WebP, at most 1 MB).
 * Stored in MongoDB (profile_images, one document per user, replaced on
 * re-upload) and linked from the user's profile.
 */
export const PUT = authedRoute(async ({ req, auth, ip }) => {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BYTES) throw new ApiError("payload_too_large", "Choose an image under 1 MB.");
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length === 0) throw new ApiError("bad_request", "No image received.");
  if (buf.length > MAX_BYTES) throw new ApiError("payload_too_large", "Choose an image under 1 MB.");
  const contentType = sniffImage(buf);
  if (!contentType) throw new ApiError("validation", "Use a JPEG, PNG or WebP image.");

  const userId = auth.user._id;
  const doc = await ProfileImage.findOneAndUpdate(
    { userId },
    { $set: { contentType, data: buf, size: buf.length }, $setOnInsert: { userId } },
    { upsert: true, new: true, projection: { updatedAt: 1 } },
  ).lean();
  const version = new Date((doc as unknown as { updatedAt: Date }).updatedAt ?? Date.now()).getTime();
  const avatarUrl = `/api/users/${userId}/avatar?v=${version}`;
  await Promise.all([
    Profile.updateOne({ userId }, { $set: { avatarUrl }, $setOnInsert: { userId } }, { upsert: true }),
    User.updateOne({ _id: userId }, { $set: { avatarUrl } }),
  ]);
  await logSecurity("avatar_updated", { userId, ipPrefix: ipPrefix(ip), userAgent: userAgent(req) });
  return ok({ me: await getMeSummary(userId) });
}, { limit: "upload" });

/** DELETE /api/me/avatar — remove the picture and fall back to initials. */
export const DELETE = authedRoute(async ({ req, auth, ip }) => {
  const userId = auth.user._id;
  await deleteProfileImage(userId);
  await Promise.all([
    Profile.updateOne({ userId }, { $unset: { avatarUrl: 1 } }),
    User.updateOne({ _id: userId }, { $unset: { avatarUrl: 1 } }),
  ]);
  await logSecurity("avatar_updated", { userId, ipPrefix: ipPrefix(ip), userAgent: userAgent(req), meta: { removed: true } });
  return ok({ me: await getMeSummary(userId) });
});
