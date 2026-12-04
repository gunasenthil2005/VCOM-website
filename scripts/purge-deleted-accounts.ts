/**
 * Completes account deletions whose 14-day grace period has passed.
 * Run daily (e.g. a Vercel Cron hitting a protected route, or a GitHub Action).
 *
 * For each due request: deletes the user's content and relationships, then
 * anonymises the user document (keeps the _id so foreign keys in other users'
 * threads resolve to "Deleted account") and removes credentials.
 * Media files in storage must be deleted via the storage provider (TODO when
 * Cloudinary is configured). Security logs expire via their own 90-day TTL.
 *
 * Dry run by default — pass --apply to actually delete.
 */
import mongoose from "mongoose";
import * as M from "../src/models";

const APPLY = process.argv.includes("--apply");

async function purge(userId: mongoose.Types.ObjectId) {
  const ops = [
    M.Post.deleteMany({ authorId: userId }),
    M.Comment.updateMany({ authorId: userId }, { body: "[deleted]", deletedAt: new Date() }),
    M.Thread.updateMany({ authorId: userId }, { body: "[deleted]", removedAt: new Date() }),
    M.Like.deleteMany({ userId }),
    M.Vote.deleteMany({ userId }),
    M.Bookmark.deleteMany({ userId }),
    M.Follower.deleteMany({ $or: [{ followerId: userId }, { followingId: userId }] }),
    M.FollowRequest.deleteMany({ $or: [{ senderId: userId }, { receiverId: userId }] }),
    M.BlockedUser.deleteMany({ $or: [{ userId }, { blockedId: userId }] }),
    M.Message.updateMany({ senderId: userId }, { body: "", media: [], deletedForEveryoneAt: new Date() }),
    M.Notification.deleteMany({ $or: [{ userId }, { actorId: userId }] }),
    M.SearchHistory.deleteMany({ userId }),
    M.UserInterest.deleteMany({ userId }),
    M.CommunityMember.deleteMany({ userId }),
    M.UserPreferences.deleteMany({ userId }),
    M.Profile.deleteMany({ userId }),
    M.ProfileImage.deleteMany({ userId }),
    M.PasswordHistory.deleteMany({ userId }),
    M.Session.deleteMany({ userId }),
    M.VerificationChallenge.deleteMany({ userId }),
    M.PasswordReset.deleteMany({ userId }),
  ];
  await Promise.all(ops);
  await M.User.updateOne(
    { _id: userId },
    {
      $set: { status: "suspended", username: `deleted_${userId}`, usernameLower: `deleted_${userId}`, fullName: "Deleted account", passwordHash: "!", emailVerified: false, phoneVerified: false },
      $unset: { email: 1, phone: 1, dateOfBirth: 1, avatarUrl: 1, lastLoginAt: 1 },
    },
  );
}

async function main() {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME;
  if (!uri || !dbName) throw new Error("Set MONGODB_URI and MONGODB_DB_NAME.");
  await mongoose.connect(uri, { dbName });
  const due = await M.AccountDeletionRequest.find({ status: "scheduled", scheduledFor: { $lte: new Date() } }).lean();
  console.info(`${due.length} account(s) due for deletion${APPLY ? "" : " (dry run — pass --apply)"}.`);
  for (const r of due) {
    if (!APPLY) continue;
    await purge(r.userId as mongoose.Types.ObjectId);
    await M.AccountDeletionRequest.updateOne({ _id: (r as { _id: unknown })._id }, { status: "completed", completedAt: new Date() });
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
