import "server-only";
import { Types } from "mongoose";
import { BlockedUser, CommunityMember, Follower, Like, Post, Profile, User, UserInterest, UserPreferences } from "@/models";

export type PostView = {
  id: string; kind: string; caption: string; hashtags: string[]; createdAt: string; editedAt: string | null;
  likeCount: number; commentCount: number; likedByMe: boolean; mine: boolean;
  author: { username: string; displayName: string; avatarUrl: string | null };
  media: Array<{ kind: string; url: string; thumbnailUrl?: string; alt?: string }>;
};

/**
 * Rule-based recommendation (no ML — documented as such):
 *   candidate posts = from people I follow ∪ communities I joined ∪ categories I follow,
 *   excluding blocked/muted authors; newest first with cursor pagination.
 * If personalisation is off, or nothing matches yet, falls back to recent public posts.
 */
export async function getHomeFeed(userId: Types.ObjectId, opts: { cursor?: string; limit: number }) {
  const [prefs, following, communities, interests, blocks] = await Promise.all([
    UserPreferences.findOne({ userId }).select("personalizedRecommendations").lean(),
    Follower.find({ followerId: userId, status: "active" }).select("followingId").lean(),
    CommunityMember.find({ userId, status: "active" }).select("communityId").lean(),
    UserInterest.find({ userId }).select("categoryId").lean(),
    BlockedUser.find({ $or: [{ userId }, { blockedId: userId, kind: "block" }] }).select("userId blockedId").lean(),
  ]);
  const hidden = blocks.map((b) => (String(b.userId) === String(userId) ? b.blockedId : b.userId));
  const base: Record<string, unknown> = { deletedAt: null, authorId: { $nin: hidden }, visibility: "public" };
  if (opts.cursor) base._id = { $lt: new Types.ObjectId(opts.cursor) };

  const personalised = prefs?.personalizedRecommendations !== false;
  const or = [
    { authorId: { $in: [userId, ...following.map((f) => f.followingId)] } },
    { communityId: { $in: communities.map((c) => c.communityId) } },
    { categoryId: { $in: interests.map((i) => i.categoryId) } },
  ];
  let posts = personalised ? await Post.find({ ...base, $or: or }).sort({ _id: -1 }).limit(opts.limit + 1).lean() : [];
  let source: "personal" | "recent" = "personal";
  if (posts.length === 0 && !opts.cursor) {
    posts = await Post.find(base).sort({ _id: -1 }).limit(opts.limit + 1).lean();
    source = "recent";
  }
  const hasMore = posts.length > opts.limit;
  const page = posts.slice(0, opts.limit);
  return { items: await hydratePosts(page, userId), nextCursor: hasMore ? String(page.at(-1)!._id) : null, source };
}

export async function hydratePosts(posts: unknown[], viewerId: Types.ObjectId): Promise<PostView[]> {
  const list = posts as unknown as Array<{ _id: Types.ObjectId; authorId: Types.ObjectId; kind: string; caption: string; hashtags: string[]; createdAt: Date; editedAt: Date | null; likeCount: number; commentCount: number; media: PostView["media"] }>;
  const authorIds = [...new Set(list.map((p) => String(p.authorId)))];
  const [users, profiles, likes] = await Promise.all([
    User.find({ _id: { $in: authorIds } }).select("username").lean(),
    Profile.find({ userId: { $in: authorIds } }).select("userId displayName avatarUrl").lean(),
    Like.find({ userId: viewerId, postId: { $in: list.map((p) => p._id) } }).select("postId").lean(),
  ]);
  const uname = new Map(users.map((u) => [String(u._id), u.username]));
  const prof = new Map(profiles.map((p) => [String(p.userId), p]));
  const liked = new Set(likes.map((l) => String(l.postId)));
  return list.map((p) => ({
    id: String(p._id), kind: p.kind, caption: p.caption, hashtags: p.hashtags ?? [],
    createdAt: p.createdAt.toISOString(), editedAt: p.editedAt ? p.editedAt.toISOString() : null,
    likeCount: p.likeCount, commentCount: p.commentCount, likedByMe: liked.has(String(p._id)), mine: String(p.authorId) === String(viewerId),
    author: {
      username: uname.get(String(p.authorId)) ?? "deleted",
      displayName: prof.get(String(p.authorId))?.displayName ?? uname.get(String(p.authorId)) ?? "Deleted account",
      avatarUrl: prof.get(String(p.authorId))?.avatarUrl ?? null,
    },
    media: (p.media ?? []).map((m) => ({ kind: m.kind, url: m.url, thumbnailUrl: m.thumbnailUrl, alt: m.alt })),
  }));
}

export function extractHashtags(text: string): string[] {
  const tags = text.match(/#[\p{L}\p{N}_]{1,50}/gu) ?? [];
  return [...new Set(tags.map((t) => t.slice(1).toLowerCase()))].slice(0, 15);
}
