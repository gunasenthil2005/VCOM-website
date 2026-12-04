import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const { ObjectId } = Schema.Types;
function model<T>(name: string, schema: Schema): Model<T> {
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema);
}

/* profiles (public-facing) -------------------------------------------- */
const profileSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    displayName: { type: String, required: true, maxlength: 80 },
    bio: { type: String, default: "", maxlength: 300 },
    avatarUrl: { type: String, maxlength: 600 },
    coverUrl: { type: String, maxlength: 600 },
    website: { type: String, maxlength: 200 },
    isPrivate: { type: Boolean, default: false },
    showInterests: { type: Boolean, default: true },
    followerCount: { type: Number, default: 0 },
    followingCount: { type: Number, default: 0 },
    postCount: { type: Number, default: 0 },
  },
  { collection: "profiles", timestamps: true },
);
profileSchema.index({ userId: 1 }, { unique: true });
export type ProfileDoc = InferSchemaType<typeof profileSchema> & { _id: mongoose.Types.ObjectId };
export const Profile = model<ProfileDoc>("Profile", profileSchema);

/* profile_images — the user's profile picture, stored in MongoDB --------
 * One document per user (unique userId), so replacing a picture overwrites it.
 * Images are resized in the browser to at most 512x512 and capped at 1 MB here,
 * well under MongoDB's 16 MB document limit, so GridFS isn't needed. */
const profileImageSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    contentType: { type: String, enum: ["image/jpeg", "image/png", "image/webp"], required: true },
    data: { type: Buffer, required: true },
    size: { type: Number, required: true },
  },
  { collection: "profile_images", timestamps: true },
);
profileImageSchema.index({ userId: 1 }, { unique: true });
export type ProfileImageDoc = InferSchemaType<typeof profileImageSchema> & { _id: mongoose.Types.ObjectId };
export const ProfileImage = model<ProfileImageDoc>("ProfileImage", profileImageSchema);

/* followers ------------------------------------------------------------ */
const followerSchema = new Schema(
  {
    followerId: { type: ObjectId, ref: "User", required: true },
    followingId: { type: ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["active", "requested"], default: "active" },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "followers", versionKey: false },
);
followerSchema.index({ followerId: 1, followingId: 1 }, { unique: true });
followerSchema.index({ followingId: 1, status: 1, createdAt: -1 });
export const Follower = model<InferSchemaType<typeof followerSchema>>("Follower", followerSchema);

/* follow_requests ------------------------------------------------------ */
export const FOLLOW_REQUEST_STATUSES = ["pending", "accepted", "rejected", "cancelled"] as const;
const followRequestSchema = new Schema(
  {
    senderId: { type: ObjectId, ref: "User", required: true },
    receiverId: { type: ObjectId, ref: "User", required: true },
    status: { type: String, enum: FOLLOW_REQUEST_STATUSES, default: "pending", required: true },
    createdAt: { type: Date, default: () => new Date() },
    respondedAt: { type: Date, default: null },
  },
  { collection: "follow_requests", versionKey: false },
);
// At most one pending request per pair — duplicates are rejected by the database itself.
followRequestSchema.index({ senderId: 1, receiverId: 1 }, { unique: true, partialFilterExpression: { status: "pending" } });
followRequestSchema.index({ receiverId: 1, status: 1, createdAt: -1 });
followRequestSchema.index({ senderId: 1, createdAt: -1 });
export type FollowRequestDoc = InferSchemaType<typeof followRequestSchema> & { _id: mongoose.Types.ObjectId };
export const FollowRequest = model<FollowRequestDoc>("FollowRequest", followRequestSchema);

/* blocked_users -------------------------------------------------------- */
const blockedSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    blockedId: { type: ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["block", "mute"], default: "block" },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "blocked_users", versionKey: false },
);
blockedSchema.index({ userId: 1, blockedId: 1, kind: 1 }, { unique: true });
blockedSchema.index({ blockedId: 1, kind: 1 });
export const BlockedUser = model<InferSchemaType<typeof blockedSchema>>("BlockedUser", blockedSchema);

/* conversations -------------------------------------------------------- */
const conversationSchema = new Schema(
  {
    // Sorted pair of participant ids; pairKey makes 1:1 conversations unique.
    participantIds: [{ type: ObjectId, ref: "User", required: true }],
    pairKey: { type: String, required: true },
    status: { type: String, enum: ["active", "request"], default: "request" },
    requestedBy: { type: ObjectId, ref: "User" },
    lastMessageAt: { type: Date, default: () => new Date() },
    lastMessagePreview: { type: String, maxlength: 140, default: "" },
    reads: [{ userId: { type: ObjectId, ref: "User" }, lastReadAt: Date, _id: false }],
  },
  { collection: "conversations", timestamps: true },
);
conversationSchema.index({ pairKey: 1 }, { unique: true });
conversationSchema.index({ participantIds: 1, lastMessageAt: -1 });
export type ConversationDoc = InferSchemaType<typeof conversationSchema> & { _id: mongoose.Types.ObjectId };
export const Conversation = model<ConversationDoc>("Conversation", conversationSchema);

/* messages ------------------------------------------------------------- */
const messageSchema = new Schema(
  {
    conversationId: { type: ObjectId, ref: "Conversation", required: true },
    senderId: { type: ObjectId, ref: "User", required: true },
    body: { type: String, default: "", maxlength: 4000 },
    media: [{ kind: String, url: String, publicId: String, _id: false }],
    deletedForEveryoneAt: { type: Date, default: null },
    deletedFor: [{ type: ObjectId, ref: "User" }],
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "messages", versionKey: false },
);
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ conversationId: 1, body: "text" });
export type MessageDoc = InferSchemaType<typeof messageSchema> & { _id: mongoose.Types.ObjectId };
export const Message = model<MessageDoc>("Message", messageSchema);

/* notifications -------------------------------------------------------- */
export const NOTIFICATION_TYPES = [
  "follow", "follow_request", "follow_accepted", "like", "comment", "reply", "mention", "message", "community", "moderation",
  "password_changed", "new_login", "suspicious_activity",
] as const;
const notificationSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    actorId: { type: ObjectId, ref: "User", default: null },
    targetType: { type: String, default: null },
    targetId: { type: ObjectId, default: null },
    text: { type: String, maxlength: 300, required: true },
    /** Short excerpt of what happened (e.g. the comment), shown under the notification. */
    preview: { type: String, maxlength: 140 },
    /** One notification per event: e.g. "like:<actor>:<post>". Unique when set, so retries never duplicate. */
    dedupeKey: { type: String, maxlength: 120 },
    readAt: { type: Date, default: null },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "notifications", versionKey: false },
);
notificationSchema.index({ dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $type: "string" } } });
notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, readAt: 1 });
notificationSchema.index({ userId: 1, type: 1, _id: -1 }); // category lists, newest first
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });
export type NotificationDoc = InferSchemaType<typeof notificationSchema> & { _id: mongoose.Types.ObjectId };
export const Notification = model<NotificationDoc>("Notification", notificationSchema);

/* search_history ------------------------------------------------------- */
const searchHistorySchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    query: { type: String, required: true, maxlength: 100 },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "search_history", versionKey: false },
);
searchHistorySchema.index({ userId: 1, createdAt: -1 });
searchHistorySchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });
export const SearchHistory = model<InferSchemaType<typeof searchHistorySchema>>("SearchHistory", searchHistorySchema);

/* reports -------------------------------------------------------------- */
const reportSchema = new Schema(
  {
    reporterId: { type: ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["post", "thread", "comment", "message", "user", "community"], required: true },
    targetId: { type: ObjectId, required: true },
    communityId: { type: ObjectId, ref: "Community", default: null },
    reason: { type: String, enum: ["spam", "harassment", "hate", "violence", "self_harm", "misinformation", "medical_misinformation", "nudity", "impersonation", "other"], required: true },
    details: { type: String, maxlength: 1000, default: "" },
    status: { type: String, enum: ["open", "actioned", "dismissed"], default: "open" },
    resolvedBy: { type: ObjectId, ref: "User", default: null },
  },
  { collection: "reports", timestamps: true },
);
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ communityId: 1, status: 1 });
reportSchema.index({ reporterId: 1, targetType: 1, targetId: 1 }, { unique: true });
export const Report = model<InferSchemaType<typeof reportSchema>>("Report", reportSchema);

/* user_preferences ----------------------------------------------------- */
const userPreferencesSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    theme: { type: String, enum: ["system", "dark", "light"], default: "system" },
    reducedMotion: { type: Boolean, default: false },
    messagePermission: { type: String, enum: ["everyone", "following", "nobody"], default: "following" },
    personalizedRecommendations: { type: Boolean, default: true },
    saveSearchHistory: { type: Boolean, default: true },
    notify: {
      follows: { type: Boolean, default: true },
      likes: { type: Boolean, default: true },
      comments: { type: Boolean, default: true },
      messages: { type: Boolean, default: true },
      community: { type: Boolean, default: true },
      security: { type: Boolean, default: true }, // cannot be disabled in UI
    },
  },
  { collection: "user_preferences", timestamps: true },
);
userPreferencesSchema.index({ userId: 1 }, { unique: true });
export const UserPreferences = model<InferSchemaType<typeof userPreferencesSchema>>("UserPreferences", userPreferencesSchema);

/* account_deletion_requests -------------------------------------------- */
const accountDeletionSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    requestedAt: { type: Date, default: () => new Date() },
    scheduledFor: { type: Date, required: true },
    status: { type: String, enum: ["scheduled", "cancelled", "completed"], default: "scheduled" },
    completedAt: { type: Date, default: null },
  },
  { collection: "account_deletion_requests", versionKey: false },
);
accountDeletionSchema.index({ userId: 1, status: 1 });
accountDeletionSchema.index({ status: 1, scheduledFor: 1 });
export const AccountDeletionRequest = model<InferSchemaType<typeof accountDeletionSchema>>("AccountDeletionRequest", accountDeletionSchema);
