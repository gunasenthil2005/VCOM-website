import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

/**
 * users — account identity and credentials. Never serialize this document
 * directly to a client; use toPublicUser() / toSelfUser() in services/users.ts.
 */
const userSchema = new Schema(
  {
    username: { type: String, required: true, trim: true, maxlength: 30 },
    usernameLower: { type: String, required: true, lowercase: true },
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, lowercase: true, trim: true, maxlength: 254 },
    emailVerified: { type: Boolean, default: false },
    phone: { type: String, trim: true, maxlength: 20 }, // E.164
    phoneVerified: { type: Boolean, default: false },
    passwordHash: { type: String, required: true, select: false },
    passwordChangedAt: { type: Date, default: () => new Date() },
    dateOfBirth: { type: Date, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    status: {
      type: String,
      enum: ["pending", "active", "deactivated", "pending_deletion", "suspended"],
      default: "pending",
      index: true,
    },
    // Only set while status === "pending": a TTL index removes abandoned sign-ups,
    // which also releases the reserved username.
    pendingExpiresAt: { type: Date },
    termsAcceptedAt: { type: Date, required: true },
    privacyAcceptedAt: { type: Date, required: true },
    mfa: {
      totpEnabled: { type: Boolean, default: false },
      totpSecretEnc: { type: String, select: false },
    },
    avatarUrl: { type: String, maxlength: 500 },
    lastLoginAt: { type: Date },
  },
  { timestamps: true, collection: "users" },
);

userSchema.index({ usernameLower: 1 }, { unique: true, name: "uniq_username_ci" });
// A verified email / phone may belong to only one account. Pending sign-ups may
// share an address; the first to verify wins (the index rejects the second).
userSchema.index(
  { email: 1 },
  { unique: true, name: "uniq_verified_email", partialFilterExpression: { emailVerified: true } },
);
userSchema.index(
  { phone: 1 },
  { unique: true, name: "uniq_verified_phone", partialFilterExpression: { phoneVerified: true } },
);
userSchema.index({ email: 1, status: 1 });
userSchema.index({ phone: 1, status: 1 });
userSchema.index({ pendingExpiresAt: 1 }, { expireAfterSeconds: 0, name: "ttl_pending_signup" });
userSchema.index({ usernameLower: "text", fullName: "text" }, { name: "text_user_search" });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };

export const User: Model<UserDoc> =
  (mongoose.models.User as Model<UserDoc>) ?? mongoose.model<UserDoc>("User", userSchema);
