import "server-only";
import { Types } from "mongoose";
import { ApiError } from "@/lib/api/handler";
import { BlockedUser, Follower, FollowRequest, Notification, Profile, User } from "@/models";
import { notificationAllowed } from "@/services/profile";
import { notify, retract, type Relationship } from "@/services/notifications";

/**
 * Follows and follow requests.
 *
 * - Every follow is recorded in `follow_requests` (sender, receiver, status, createdAt).
 * - Public account: the request is accepted at once and the follow starts.
 * - Private account: the request stays `pending` until the receiver accepts or rejects it.
 * - Active relationships live in `followers` (unique per pair), which the follower and
 *   following counts are counted from.
 */

type Id = Types.ObjectId | string;
const oid = (v: Id) => (typeof v === "string" ? new Types.ObjectId(v) : v);

export const followKey = (from: Id, to: Id) => `follow:${from}:${to}`;
export const requestKey = (requestId: Id) => `follow_request:${requestId}`;
export const acceptedKey = (requestId: Id) => `follow_accepted:${requestId}`;

export async function getRelationship(viewer: Id, target: Id): Promise<Relationship> {
  if (String(viewer) === String(target)) return "self";
  const [following, pending] = await Promise.all([
    Follower.exists({ followerId: oid(viewer), followingId: oid(target), status: "active" }),
    FollowRequest.exists({ senderId: oid(viewer), receiverId: oid(target), status: "pending" }),
  ]);
  return following ? "following" : pending ? "requested" : "none";
}

/** Creates the active follow if it doesn't exist yet. Returns true when it was new. */
async function startFollowing(from: Types.ObjectId, to: Types.ObjectId) {
  let created = false;
  try {
    await Follower.create({ followerId: from, followingId: to, status: "active" });
    created = true;
  } catch (e) {
    if ((e as { code?: number }).code !== 11000) throw e;
    // An older row with another status may exist; promote it once.
    const r = await Follower.updateOne({ followerId: from, followingId: to, status: { $ne: "active" } }, { status: "active" });
    created = r.modifiedCount === 1;
  }
  if (created) {
    await Promise.all([
      Profile.updateOne({ userId: to }, { $inc: { followerCount: 1 } }),
      Profile.updateOne({ userId: from }, { $inc: { followingCount: 1 } }),
    ]);
  }
  return created;
}

export async function followUser(sender: { _id: Types.ObjectId; username: string }, targetIdRaw: string): Promise<{ state: Relationship }> {
  const me = sender._id;
  const target = oid(targetIdRaw);
  if (String(me) === String(target)) throw new ApiError("validation", "You can't follow yourself.");
  const user = await User.findOne({ _id: target, status: "active" }).select("_id").lean();
  const blocked = user && (await BlockedUser.exists({
    kind: "block",
    $or: [{ userId: target, blockedId: me }, { userId: me, blockedId: target }],
  }));
  if (!user || blocked) throw new ApiError("not_found", "That account isn't available.");

  if (await Follower.exists({ followerId: me, followingId: target, status: "active" })) return { state: "following" };

  const profile = await Profile.findOne({ userId: target }).select("isPrivate").lean();
  if (profile?.isPrivate) {
    let request;
    try {
      request = await FollowRequest.create({ senderId: me, receiverId: target, status: "pending" });
    } catch (e) {
      if ((e as { code?: number }).code === 11000) return { state: "requested" }; // already pending
      throw e;
    }
    // Requests are always delivered: the receiver has to be able to answer them.
    await notify({
      userId: target, type: "follow_request", actorId: me, targetType: "follow_request", targetId: request._id,
      text: `@${sender.username} requested to follow you.`, dedupeKey: requestKey(request._id),
    });
    return { state: "requested" };
  }

  const created = await startFollowing(me, target);
  if (created) {
    await FollowRequest.create({ senderId: me, receiverId: target, status: "accepted", respondedAt: new Date() });
    if (await notificationAllowed(target, "follows")) {
      await notify({ userId: target, type: "follow", actorId: me, text: `@${sender.username} started following you.`, dedupeKey: followKey(me, target) });
    }
  }
  return { state: "following" };
}

/** Unfollow, or withdraw a pending request. Both are safe to repeat. */
export async function unfollowUser(meRaw: Id, targetIdRaw: string): Promise<{ state: Relationship }> {
  const me = oid(meRaw);
  const target = oid(targetIdRaw);
  const pending = await FollowRequest.findOneAndUpdate(
    { senderId: me, receiverId: target, status: "pending" },
    { status: "cancelled", respondedAt: new Date() },
  ).lean();
  if (pending) await retract(requestKey(pending._id));

  const r = await Follower.deleteOne({ followerId: me, followingId: target, status: "active" });
  if (r.deletedCount === 1) {
    await Promise.all([
      Profile.updateOne({ userId: target, followerCount: { $gt: 0 } }, { $inc: { followerCount: -1 } }),
      Profile.updateOne({ userId: me, followingCount: { $gt: 0 } }, { $inc: { followingCount: -1 } }),
      retract(followKey(me, target)),
    ]);
  }
  return { state: "none" };
}

/** Accept or reject a request sent to you. Only the receiver can answer, and only once. */
export async function respondToRequest(me: { _id: Types.ObjectId; username: string }, requestIdRaw: string, action: "accept" | "reject") {
  const requestId = oid(requestIdRaw);
  const status = action === "accept" ? "accepted" : "rejected";
  const request = await FollowRequest.findOneAndUpdate(
    { _id: requestId, receiverId: me._id, status: "pending" },
    { status, respondedAt: new Date() },
    { new: true },
  ).lean();
  if (!request) {
    const existing = await FollowRequest.findOne({ _id: requestId, receiverId: me._id }).select("status").lean();
    if (!existing) throw new ApiError("not_found", "That follow request doesn't exist.");
    throw new ApiError("conflict", existing.status === "cancelled" ? "This request was withdrawn." : `You already ${existing.status} this request.`);
  }
  await Notification.updateOne({ dedupeKey: requestKey(request._id), userId: me._id }, { readAt: new Date() });

  if (action === "accept") {
    await startFollowing(request.senderId, me._id);
    if (await notificationAllowed(request.senderId, "follows")) {
      await notify({
        userId: request.senderId, type: "follow_accepted", actorId: me._id,
        text: `@${me.username} accepted your follow request.`, dedupeKey: acceptedKey(request._id),
      });
    }
  }
  return { status, relationship: await getRelationship(me._id, request.senderId) };
}
