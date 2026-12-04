import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const { ObjectId } = Schema.Types;
function model<T>(name: string, schema: Schema): Model<T> {
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema);
}

/* categories ---------------------------------------------------------- */
const categorySchema = new Schema(
  {
    slug: { type: String, required: true, lowercase: true, maxlength: 60 },
    name: { type: String, required: true, maxlength: 60 },
    description: { type: String, required: true, maxlength: 200 },
    icon: { type: String, required: true, maxlength: 40 }, // lucide icon name
    hue: { type: Number, min: 0, max: 360, default: 260 },
    sensitive: { type: Boolean, default: false }, // e.g. medical: show disclaimers
    order: { type: Number, default: 0 },
    followerCount: { type: Number, default: 0 },
    communityCount: { type: Number, default: 0 },
    activity7d: { type: Number, default: 0 }, // recomputed by job; drives "trending"
  },
  { collection: "categories", timestamps: true },
);
categorySchema.index({ slug: 1 }, { unique: true });
categorySchema.index({ name: "text", description: "text" });
export type CategoryDoc = InferSchemaType<typeof categorySchema> & { _id: mongoose.Types.ObjectId };
export const Category = model<CategoryDoc>("Category", categorySchema);

/* user_interests ------------------------------------------------------- */
const userInterestSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    categoryId: { type: ObjectId, ref: "Category", required: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "user_interests", versionKey: false },
);
userInterestSchema.index({ userId: 1, categoryId: 1 }, { unique: true });
userInterestSchema.index({ categoryId: 1 });
export const UserInterest = model<InferSchemaType<typeof userInterestSchema>>("UserInterest", userInterestSchema);

/* communities ---------------------------------------------------------- */
const communitySchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 40 },
    nameLower: { type: String, required: true, lowercase: true },
    description: { type: String, default: "", maxlength: 500 },
    categoryId: { type: ObjectId, ref: "Category", required: true },
    visibility: { type: String, enum: ["public", "restricted", "private"], default: "public" },
    bannerUrl: { type: String, maxlength: 500 },
    iconUrl: { type: String, maxlength: 500 },
    rules: [{ title: { type: String, maxlength: 100 }, body: { type: String, maxlength: 500 } }],
    ownerId: { type: ObjectId, ref: "User", required: true },
    memberCount: { type: Number, default: 1 },
    activity7d: { type: Number, default: 0 },
  },
  { collection: "communities", timestamps: true },
);
communitySchema.index({ nameLower: 1 }, { unique: true });
communitySchema.index({ categoryId: 1, memberCount: -1 });
communitySchema.index({ name: "text", description: "text" });
export type CommunityDoc = InferSchemaType<typeof communitySchema> & { _id: mongoose.Types.ObjectId };
export const Community = model<CommunityDoc>("Community", communitySchema);

/* community_members ---------------------------------------------------- */
const communityMemberSchema = new Schema(
  {
    communityId: { type: ObjectId, ref: "Community", required: true },
    userId: { type: ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["member", "moderator", "owner"], default: "member" },
    status: { type: String, enum: ["active", "requested", "banned"], default: "active" },
    joinedAt: { type: Date, default: () => new Date() },
  },
  { collection: "community_members", versionKey: false },
);
communityMemberSchema.index({ communityId: 1, userId: 1 }, { unique: true });
communityMemberSchema.index({ userId: 1, status: 1 });
export type CommunityMemberDoc = InferSchemaType<typeof communityMemberSchema>;
export const CommunityMember = model<CommunityMemberDoc>("CommunityMember", communityMemberSchema);

/* posts (feed content: text / image / video) --------------------------- */
const mediaSchema = new Schema(
  {
    kind: { type: String, enum: ["image", "video"], required: true },
    publicId: { type: String, required: true, maxlength: 300 }, // storage key (owner-scoped folder)
    url: { type: String, required: true, maxlength: 600 },
    thumbnailUrl: { type: String, maxlength: 600 },
    width: Number,
    height: Number,
    durationSec: Number,
    bytes: Number,
    alt: { type: String, maxlength: 300 },
  },
  { _id: false },
);
const postSchema = new Schema(
  {
    authorId: { type: ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ["text", "image", "video"], required: true },
    caption: { type: String, default: "", maxlength: 2200 },
    hashtags: [{ type: String, lowercase: true, maxlength: 50 }],
    media: { type: [mediaSchema], default: [] },
    categoryId: { type: ObjectId, ref: "Category", default: null },
    communityId: { type: ObjectId, ref: "Community", default: null },
    visibility: { type: String, enum: ["public", "followers"], default: "public" },
    likeCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    shareCount: { type: Number, default: 0 },
    editedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { collection: "posts", timestamps: true },
);
postSchema.index({ authorId: 1, createdAt: -1 });
postSchema.index({ categoryId: 1, createdAt: -1 });
postSchema.index({ communityId: 1, createdAt: -1 });
postSchema.index({ hashtags: 1, createdAt: -1 });
postSchema.index({ caption: "text", hashtags: "text" });
export type PostDoc = InferSchemaType<typeof postSchema> & { _id: mongoose.Types.ObjectId };
export const Post = model<PostDoc>("Post", postSchema);

/* threads (community discussions) -------------------------------------- */
const threadSchema = new Schema(
  {
    communityId: { type: ObjectId, ref: "Community", required: true },
    authorId: { type: ObjectId, ref: "User", required: true },
    title: { type: String, required: true, maxlength: 300 },
    body: { type: String, default: "", maxlength: 20000 },
    kind: { type: String, enum: ["discussion", "question"], default: "discussion" },
    media: { type: [mediaSchema], default: [] },
    score: { type: Number, default: 0 },
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    hotRank: { type: Number, default: 0 }, // recomputed on vote: log10(|score|) + age term
    pinned: { type: Boolean, default: false },
    locked: { type: Boolean, default: false },
    removedAt: { type: Date, default: null },
  },
  { collection: "threads", timestamps: true },
);
threadSchema.index({ communityId: 1, pinned: -1, hotRank: -1 });
threadSchema.index({ communityId: 1, createdAt: -1 });
threadSchema.index({ communityId: 1, score: -1 });
threadSchema.index({ title: "text", body: "text" });
export type ThreadDoc = InferSchemaType<typeof threadSchema> & { _id: mongoose.Types.ObjectId };
export const Thread = model<ThreadDoc>("Thread", threadSchema);

/* comments (nested via parentId + materialized path) ------------------- */
const commentSchema = new Schema(
  {
    targetType: { type: String, enum: ["post", "thread"], required: true },
    targetId: { type: ObjectId, required: true },
    authorId: { type: ObjectId, ref: "User", required: true },
    parentId: { type: ObjectId, ref: "Comment", default: null },
    path: { type: String, default: "" }, // "rootId/childId/..." for subtree reads
    depth: { type: Number, default: 0, max: 8 },
    body: { type: String, required: true, maxlength: 10000 },
    score: { type: Number, default: 0 },
    editedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { collection: "comments", timestamps: true },
);
commentSchema.index({ targetType: 1, targetId: 1, path: 1 });
commentSchema.index({ authorId: 1, createdAt: -1 });
export type CommentDoc = InferSchemaType<typeof commentSchema> & { _id: mongoose.Types.ObjectId };
export const Comment = model<CommentDoc>("Comment", commentSchema);

/* votes (one per user per target) -------------------------------------- */
const voteSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["thread", "comment"], required: true },
    targetId: { type: ObjectId, required: true },
    value: { type: Number, enum: [-1, 1], required: true },
  },
  { collection: "votes", timestamps: true },
);
voteSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
export const Vote = model<InferSchemaType<typeof voteSchema>>("Vote", voteSchema);

/* likes (posts) -------------------------------------------------------- */
const likeSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    postId: { type: ObjectId, ref: "Post", required: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "likes", versionKey: false },
);
likeSchema.index({ userId: 1, postId: 1 }, { unique: true });
likeSchema.index({ postId: 1 });
export const Like = model<InferSchemaType<typeof likeSchema>>("Like", likeSchema);

/* bookmarks ------------------------------------------------------------ */
const bookmarkSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["post", "thread"], required: true },
    targetId: { type: ObjectId, required: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "bookmarks", versionKey: false },
);
bookmarkSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });
bookmarkSchema.index({ userId: 1, createdAt: -1 });
export const Bookmark = model<InferSchemaType<typeof bookmarkSchema>>("Bookmark", bookmarkSchema);
