import { ApiError, authedRoute, ok } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { Like, Post } from "@/models";
import { notificationAllowed } from "@/services/profile";
import { notify, retract } from "@/services/notifications";

const likeKey = (userId: unknown, postId: string) => `like:${userId}:${postId}`;

export const runtime = "nodejs";

/** POST /api/posts/:id/like — idempotent (unique index on userId+postId). */
export const POST = authedRoute<{ id: string }>(async ({ auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  const post = await Post.findOne({ _id: id, deletedAt: null }).select("authorId").lean();
  if (!post) throw new ApiError("not_found", "Post not found.");
  try {
    await Like.create({ userId: auth.user._id, postId: id });
  } catch (e) {
    if ((e as { code?: number }).code === 11000) return ok({ liked: true });
    throw e;
  }
  const updated = await Post.findByIdAndUpdate(id, { $inc: { likeCount: 1 } }, { new: true }).select("likeCount").lean();
  if (String(post.authorId) !== String(auth.user._id) && (await notificationAllowed(post.authorId, "likes"))) {
    await notify({
      userId: post.authorId, type: "like", actorId: auth.user._id, targetType: "post", targetId: id,
      text: `@${auth.user.username} liked your post.`, dedupeKey: likeKey(auth.user._id, id),
    });
  }
  return ok({ liked: true, likeCount: updated?.likeCount ?? 0 });
}, { limit: "write" });

/** DELETE /api/posts/:id/like */
export const DELETE = authedRoute<{ id: string }>(async ({ auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  const r = await Like.deleteOne({ userId: auth.user._id, postId: id });
  if (r.deletedCount === 1) await retract(likeKey(auth.user._id, id)); // an undone like leaves no notification
  const updated = r.deletedCount === 1
    ? await Post.findByIdAndUpdate(id, { $inc: { likeCount: -1 } }, { new: true }).select("likeCount").lean()
    : await Post.findById(id).select("likeCount").lean();
  return ok({ liked: false, likeCount: updated?.likeCount ?? 0 });
});
