import "server-only";
import { Types } from "mongoose";
import { Follower, FollowRequest, Notification, Post, Profile, User } from "@/models";

/**
 * Social notifications: every row is written by a real action (follow, follow
 * request, like, comment) and read back only for its owner (`userId` in every
 * filter). Actor names and pictures are looked up at read time, so a renamed
 * user or a new profile picture shows everywhere at once.
 */

export const NOTIFICATION_CATEGORIES = {
  all: ["follow", "follow_request", "follow_accepted", "like", "comment", "reply", "mention"],
  follows: ["follow", "follow_accepted"],
  likes: ["like"],
  comments: ["comment", "reply", "mention"],
  requests: ["follow_request"],
} as const;
export type NotificationCategory = keyof typeof NOTIFICATION_CATEGORIES;
export const SOCIAL_TYPES: readonly string[] = NOTIFICATION_CATEGORIES.all;

type SocialType = (typeof NOTIFICATION_CATEGORIES.all)[number];
export type Relationship = "self" | "following" | "requested" | "none";

export interface NotificationView {
  id: string;
  type: SocialType;
  read: boolean;
  createdAt: string;
  actor: { id: string; username: string; name: string; avatarUrl: string | null };
  message: string;
  preview: string | null;
  postId: string | null;
  /** Follow requests only: the request's current status in the database. */
  request: { id: string; status: "pending" | "accepted" | "rejected" | "cancelled" } | null;
  /** Your relationship to the actor, for the follow-back button. */
  relationship: Relationship;
}

const MESSAGES: Record<SocialType, string> = {
  follow: "started following you.",
  follow_request: "requested to follow you.",
  follow_accepted: "accepted your follow request.",
  like: "liked your post.",
  comment: "commented on your post.",
  reply: "replied to your comment.",
  mention: "mentioned you.",
};

type Id = Types.ObjectId | string;
const oid = (v: Id) => (typeof v === "string" ? new Types.ObjectId(v) : v);

/**
 * Create a notification. With a dedupeKey the write is an upsert guarded by a
 * unique index, so a retried or repeated action never produces a second row.
 */
export async function notify(input: {
  userId: Id; type: SocialType; actorId: Id; text: string;
  targetType?: string; targetId?: Id; preview?: string; dedupeKey?: string;
}) {
  if (String(input.userId) === String(input.actorId)) return;
  const doc = {
    userId: oid(input.userId), type: input.type, actorId: oid(input.actorId), text: input.text.slice(0, 300),
    targetType: input.targetType ?? null, targetId: input.targetId ? oid(input.targetId) : null,
    ...(input.preview ? { preview: input.preview.slice(0, 140) } : {}),
    readAt: null, createdAt: new Date(),
  };
  if (!input.dedupeKey) {
    await Notification.create(doc);
    return;
  }
  try {
    await Notification.updateOne({ dedupeKey: input.dedupeKey }, { $setOnInsert: doc }, { upsert: true });
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e; // a concurrent identical write won the race
  }
}

/** Remove a notification whose cause was undone (unlike, unfollow, cancelled request). */
export async function retract(dedupeKey: string) {
  await Notification.deleteOne({ dedupeKey });
}

export function unreadCount(userId: Id) {
  return Notification.countDocuments({ userId: oid(userId), type: { $in: SOCIAL_TYPES }, readAt: null });
}

/** Cheap summary used by the live stream to detect inserts, deletions and reads. */
export async function notificationFingerprint(userId: Id) {
  const filter = { userId: oid(userId), type: { $in: SOCIAL_TYPES } };
  const [latest, total, unread] = await Promise.all([
    Notification.findOne(filter).sort({ _id: -1 }).select("_id").lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);
  return { key: `${latest?._id ?? "none"}:${total}:${unread}`, unread };
}

export async function listNotifications(userId: Id, opts: { category: NotificationCategory; cursor?: string; limit: number }) {
  const me = oid(userId);
  const filter: Record<string, unknown> = { userId: me, type: { $in: NOTIFICATION_CATEGORIES[opts.category] } };
  if (opts.cursor) filter._id = { $lt: new Types.ObjectId(opts.cursor) };
  const rows = await Notification.find(filter).sort({ _id: -1 }).limit(opts.limit + 1).lean();
  const page = rows.slice(0, opts.limit);

  const actorIds = [...new Set(page.filter((n) => n.actorId).map((n) => String(n.actorId)))].map((s) => new Types.ObjectId(s));
  const requestIds = page.filter((n) => n.type === "follow_request" && n.targetId).map((n) => n.targetId!);
  const likedPostIds = page.filter((n) => n.type === "like" && n.targetId).map((n) => n.targetId!);

  const [users, profiles, requests, following, pendingOut, posts] = await Promise.all([
    User.find({ _id: { $in: actorIds }, status: "active" }).select("username fullName avatarUrl").lean(),
    Profile.find({ userId: { $in: actorIds } }).select("userId displayName").lean(),
    FollowRequest.find({ _id: { $in: requestIds }, receiverId: me }).select("status").lean(),
    Follower.find({ followerId: me, followingId: { $in: actorIds }, status: "active" }).select("followingId").lean(),
    FollowRequest.find({ senderId: me, receiverId: { $in: actorIds }, status: "pending" }).select("receiverId").lean(),
    Post.find({ _id: { $in: likedPostIds }, deletedAt: null }).select("caption").lean(),
  ]);
  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const nameMap = new Map(profiles.map((p) => [String(p.userId), p.displayName]));
  const requestMap = new Map(requests.map((r) => [String(r._id), r.status]));
  const followingSet = new Set(following.map((f) => String(f.followingId)));
  const pendingSet = new Set(pendingOut.map((r) => String(r.receiverId)));
  const captionMap = new Map(posts.map((p) => [String(p._id), p.caption]));

  const items: NotificationView[] = [];
  for (const n of page) {
    const actor = n.actorId ? userMap.get(String(n.actorId)) : undefined;
    if (!actor) continue; // the account that acted no longer exists
    const aid = String(actor._id);
    const type = n.type as SocialType;
    const status = type === "follow_request" && n.targetId ? requestMap.get(String(n.targetId)) : undefined;
    const caption = type === "like" && n.targetId ? captionMap.get(String(n.targetId)) : undefined;
    items.push({
      id: String(n._id),
      type,
      read: !!n.readAt,
      createdAt: new Date(n.createdAt).toISOString(),
      actor: {
        id: aid,
        username: actor.username,
        name: nameMap.get(aid) || actor.fullName || actor.username,
        // Only a picture the user actually uploaded — never a generated or sample image.
        avatarUrl: actor.avatarUrl || null,
      },
      message: MESSAGES[type] ?? n.text,
      preview: n.preview ?? (caption ? caption.slice(0, 140) : null),
      postId: n.targetType === "post" && n.targetId ? String(n.targetId) : null,
      request: status && n.targetId ? { id: String(n.targetId), status: status as NonNullable<NotificationView["request"]>["status"] } : null,
      relationship: aid === String(me) ? "self" : followingSet.has(aid) ? "following" : pendingSet.has(aid) ? "requested" : "none",
    });
  }
  return { items, nextCursor: rows.length > opts.limit ? String(page.at(-1)!._id) : null };
}

/** Mark some or all of your social notifications as read. */
export async function markRead(userId: Id, ids?: string[]) {
  const filter: Record<string, unknown> = { userId: oid(userId), readAt: null };
  if (ids) filter._id = { $in: ids.map((i) => new Types.ObjectId(i)) };
  const r = await Notification.updateMany(filter, { readAt: new Date() });
  return r.modifiedCount;
}
