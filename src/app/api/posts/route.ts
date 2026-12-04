import { z } from "zod";
import { ApiError, authedRoute, ok, parseJson } from "@/lib/api/handler";
import { objectIdSchema, paginationSchema } from "@/lib/validation/schemas";
import { extractHashtags, getHomeFeed, hydratePosts } from "@/services/feed";
import { Category, CommunityMember, Post, Profile } from "@/models";

export const runtime = "nodejs";

/** GET /api/posts?cursor=&limit= — personalised home feed. */
export const GET = authedRoute(async ({ req, auth }) => {
  const q = paginationSchema.parse(Object.fromEntries(req.nextUrl.searchParams));
  return ok(await getHomeFeed(auth.user._id, q));
});

const createSchema = z
  .object({
    caption: z.string().trim().min(1, "Write something first.").max(2200),
    categoryId: objectIdSchema.optional(),
    communityId: objectIdSchema.optional(),
  })
  .strict();

/**
 * POST /api/posts — text posts. Image/video posts additionally need a verified
 * upload from /api/media (pending until media storage credentials exist).
 */
export const POST = authedRoute(async ({ req, auth }) => {
  const body = await parseJson(req, createSchema);
  if (body.categoryId && !(await Category.exists({ _id: body.categoryId }))) throw new ApiError("validation", "Unknown topic.");
  if (body.communityId) {
    const m = await CommunityMember.exists({ communityId: body.communityId, userId: auth.user._id, status: "active" });
    if (!m) throw new ApiError("forbidden", "Join the community before posting in it.");
  }
  const post = await Post.create({
    authorId: auth.user._id, kind: "text", caption: body.caption, hashtags: extractHashtags(body.caption),
    categoryId: body.categoryId ?? null, communityId: body.communityId ?? null,
  });
  await Profile.updateOne({ userId: auth.user._id }, { $inc: { postCount: 1 } });
  const [view] = await hydratePosts([post.toObject()], auth.user._id);
  return ok({ post: view }, { status: 201 });
}, { limit: "write" });
