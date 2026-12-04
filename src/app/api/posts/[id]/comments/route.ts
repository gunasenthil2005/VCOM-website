import { z } from "zod";
import { Types } from "mongoose";
import { ApiError, authedRoute, ok, parseJson } from "@/lib/api/handler";
import { objectIdSchema } from "@/lib/validation/schemas";
import { Comment, Post, User } from "@/models";
import { notificationAllowed } from "@/services/profile";
import { notify } from "@/services/notifications";

export const runtime = "nodejs";

/** GET /api/posts/:id/comments — flattened tree ordered by materialized path. */
export const GET = authedRoute<{ id: string }>(async ({ params }) => {
  const id = objectIdSchema.parse(params.id);
  const rows = await Comment.find({ targetType: "post", targetId: id }).sort({ path: 1 }).limit(300).lean();
  const users = await User.find({ _id: { $in: rows.map((r) => r.authorId) } }).select("username").lean();
  const names = new Map(users.map((u) => [String(u._id), u.username]));
  return ok({
    comments: rows.map((c) => ({
      id: String(c._id), parentId: c.parentId ? String(c.parentId) : null, depth: c.depth,
      body: c.deletedAt ? "[deleted]" : c.body, author: c.deletedAt ? null : names.get(String(c.authorId)) ?? "deleted",
      createdAt: c.createdAt,
    })),
  });
});

const schema = z.object({ body: z.string().trim().min(1).max(10000), parentId: objectIdSchema.optional() }).strict();

/** POST /api/posts/:id/comments — comment or nested reply (max depth 8). */
export const POST = authedRoute<{ id: string }>(async ({ req, auth, params }) => {
  const id = objectIdSchema.parse(params.id);
  const { body, parentId } = await parseJson(req, schema);
  const post = await Post.findOne({ _id: id, deletedAt: null }).select("authorId").lean();
  if (!post) throw new ApiError("not_found", "Post not found.");

  let path = "";
  let depth = 0;
  let parentAuthor: Types.ObjectId | null = null;
  if (parentId) {
    const parent = await Comment.findOne({ _id: parentId, targetType: "post", targetId: id }).lean();
    if (!parent) throw new ApiError("not_found", "The comment you're replying to no longer exists.");
    if (parent.depth >= 8) throw new ApiError("validation", "This thread is too deep to reply to.");
    path = parent.path;
    depth = parent.depth + 1;
    parentAuthor = parent.authorId;
  }
  const _id = new Types.ObjectId();
  const c = await Comment.create({ _id, targetType: "post", targetId: id, authorId: auth.user._id, parentId: parentId ?? null, body, depth, path: path ? `${path}/${_id}` : String(_id) });
  await Post.updateOne({ _id: id }, { $inc: { commentCount: 1 } });

  const recipient = parentAuthor ?? post.authorId;
  if (String(recipient) !== String(auth.user._id) && (await notificationAllowed(recipient, "comments"))) {
    await notify({
      userId: recipient, type: parentAuthor ? "reply" : "comment", actorId: auth.user._id, targetType: "post", targetId: id,
      text: `@${auth.user.username} ${parentAuthor ? "replied to your comment" : "commented on your post"}.`,
      preview: body, dedupeKey: `comment:${c._id}`,
    });
  }
  return ok({ comment: { id: String(c._id), parentId: parentId ?? null, depth, body, author: auth.user.username, createdAt: c.createdAt } }, { status: 201 });
}, { limit: "write" });
