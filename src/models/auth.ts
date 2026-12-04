import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const { ObjectId } = Schema.Types;

function model<T>(name: string, schema: Schema): Model<T> {
  return (mongoose.models[name] as Model<T>) ?? mongoose.model<T>(name, schema);
}

/* ------------------------------------------------------------------ */
/* password_history — retained previous hashes (restricted collection) */
/* ------------------------------------------------------------------ */
const passwordHistorySchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    passwordHash: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "password_history", versionKey: false },
);
passwordHistorySchema.index({ userId: 1, createdAt: -1 });
export type PasswordHistoryDoc = InferSchemaType<typeof passwordHistorySchema>;
export const PasswordHistory = model<PasswordHistoryDoc>("PasswordHistory", passwordHistorySchema);

/* ------------------------------------------------------------------ */
/* verification_challenges — protected OTP records                     */
/* ------------------------------------------------------------------ */
export const OTP_PURPOSES = ["register", "login", "reset", "email_change", "phone_change", "sensitive", "delete"] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];

const verificationChallengeSchema = new Schema(
  {
    // Lookup key: SHA-256 of the opaque challenge token held in an HttpOnly cookie.
    tokenHash: { type: String, required: true },
    userId: { type: ObjectId, ref: "User", default: null }, // null => decoy (anti-enumeration)
    purpose: { type: String, enum: OTP_PURPOSES, required: true },
    channel: { type: String, enum: ["email", "phone"], default: null },
    destination: { type: String, default: null, select: false }, // email or E.164
    allowedChannels: [{ type: String, enum: ["email", "phone"] }],
    codeHmac: { type: String, default: null, select: false }, // HMAC(secret, challengeId|purpose|code)
    codeExpiresAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    sendCount: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: null },
    rememberMe: { type: Boolean, default: false },
    payload: { type: Schema.Types.Mixed, default: null, select: false }, // e.g. new email for email_change
    consumedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true }, // whole-challenge lifetime (TTL)
  },
  { collection: "verification_challenges", timestamps: { createdAt: true, updatedAt: false } },
);
verificationChallengeSchema.index({ tokenHash: 1 }, { unique: true });
verificationChallengeSchema.index({ userId: 1, purpose: 1, consumedAt: 1 });
verificationChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0, name: "ttl_challenge" });
export type VerificationChallengeDoc = InferSchemaType<typeof verificationChallengeSchema> & { _id: mongoose.Types.ObjectId };
export const VerificationChallenge = model<VerificationChallengeDoc>("VerificationChallenge", verificationChallengeSchema);

/* ------------------------------------------------------------------ */
/* password_reset_requests — short-lived, single-use authorizations    */
/* ------------------------------------------------------------------ */
const passwordResetSchema = new Schema(
  {
    tokenHash: { type: String, required: true },
    userId: { type: ObjectId, ref: "User", required: true },
    usedAt: { type: Date, default: null },
    expiresAt: { type: Date, required: true },
  },
  { collection: "password_reset_requests", timestamps: { createdAt: true, updatedAt: false } },
);
passwordResetSchema.index({ tokenHash: 1 }, { unique: true });
passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export type PasswordResetDoc = InferSchemaType<typeof passwordResetSchema> & { _id: mongoose.Types.ObjectId };
export const PasswordReset = model<PasswordResetDoc>("PasswordReset", passwordResetSchema);

/* ------------------------------------------------------------------ */
/* sessions — server-side session records                              */
/* ------------------------------------------------------------------ */
const sessionSchema = new Schema(
  {
    tokenHash: { type: String, required: true }, // SHA-256 of the cookie value
    userId: { type: ObjectId, ref: "User", required: true },
    rememberMe: { type: Boolean, default: false },
    createdAt: { type: Date, default: () => new Date() },
    lastSeenAt: { type: Date, default: () => new Date() },
    idleExpiresAt: { type: Date, required: true },
    absoluteExpiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
    revokedReason: { type: String, default: null },
    reauthAt: { type: Date, default: () => new Date() }, // last password/OTP proof
    ipPrefix: { type: String, default: null }, // truncated IP (/24 or /48) — privacy
    userAgent: { type: String, default: null, maxlength: 300 },
    device: { browser: String, os: String, type: { type: String } },
  },
  { collection: "sessions", versionKey: false },
);
sessionSchema.index({ tokenHash: 1 }, { unique: true });
sessionSchema.index({ userId: 1, revokedAt: 1 });
sessionSchema.index({ absoluteExpiresAt: 1 }, { expireAfterSeconds: 0, name: "ttl_session" });
export type SessionDoc = InferSchemaType<typeof sessionSchema> & { _id: mongoose.Types.ObjectId };
export const Session = model<SessionDoc>("Session", sessionSchema);

/* ------------------------------------------------------------------ */
/* security_logs — security-relevant activity (90-day retention)       */
/* ------------------------------------------------------------------ */
export const SECURITY_EVENTS = [
  "register_started", "account_activated", "login_password_ok", "login_failed", "login_success",
  "logout", "logout_all", "session_revoked", "otp_failed", "otp_locked", "password_changed",
  "password_reset", "account_deletion_requested", "account_deletion_cancelled", "account_restored",
  "suspicious_login", "registration_existing_contact",
  "password_set", "profile_updated", "username_changed", "avatar_updated", "preferences_updated",
] as const;
const securityLogSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", default: null },
    event: { type: String, enum: SECURITY_EVENTS, required: true },
    ipPrefix: { type: String, default: null },
    userAgent: { type: String, default: null, maxlength: 300 },
    meta: { type: Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: () => new Date() },
  },
  { collection: "security_logs", versionKey: false },
);
securityLogSchema.index({ userId: 1, createdAt: -1 });
securityLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90, name: "ttl_security_log_90d" });
export type SecurityLogDoc = InferSchemaType<typeof securityLogSchema>;
export const SecurityLog = model<SecurityLogDoc>("SecurityLog", securityLogSchema);

/* ------------------------------------------------------------------ */
/* rate_limits — distributed token buckets (no extra service needed)   */
/* ------------------------------------------------------------------ */
const rateLimitSchema = new Schema(
  {
    _id: { type: String }, // "<policy>:<key-hash>"
    tokens: { type: Number, required: true },
    updatedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { collection: "rate_limits", versionKey: false },
);
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const RateLimitBucket = model<{ _id: string; tokens: number; updatedAt: Date; expiresAt: Date }>("RateLimitBucket", rateLimitSchema);

/* ------------------------------------------------------------------ */
/* captcha_tokens — reject CAPTCHA token replay                        */
/* ------------------------------------------------------------------ */
const captchaTokenSchema = new Schema(
  { _id: { type: String }, expiresAt: { type: Date, required: true } },
  { collection: "captcha_tokens", versionKey: false },
);
captchaTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const CaptchaToken = model<{ _id: string; expiresAt: Date }>("CaptchaToken", captchaTokenSchema);
