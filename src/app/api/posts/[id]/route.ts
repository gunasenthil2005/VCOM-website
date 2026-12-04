import { z } from "zod";
import { ApiError, authedRoute, ok, parseJson } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { extractHashtags } from "@/services/feed";
import { Post, Profile } from "@/models";

export const runtime = "nodejs";

const editSchema = z.object({ caption: z.string().trim().min(1).max(2200) }).strict();

/** PATCH /api/posts/:id — author only. */
export const PATCH = authedRoute<{ id: string }>(async ({ req, auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  const { caption } = await parseJson(req, editSchema);
  const r = await Post.updateOne(
    { _id: id, authorId: auth.user._id, deletedAt: null },
    { caption, hashtags: extractHashtags(caption), editedAt: new Date() },
  );
  if (r.matchedCount !== 1) throw new ApiError("not_found", "Post not found.");
  return ok({ updated: true });
}, { limit: "write" });

/** DELETE /api/posts/:id — author only (soft delete; media cleanup job removes files). */
export const DELETE = authedRoute<{ id: string }>(async ({ auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  const r = await Post.updateOne({ _id: id, authorId: auth.user._id, deletedAt: null }, { deletedAt: new Date() });
  if (r.modifiedCount !== 1) throw new ApiError("not_found", "Post not found.");
  await Profile.updateOne({ userId: auth.user._id }, { $inc: { postCount: -1 } });
  return ok({ deleted: true });
});
