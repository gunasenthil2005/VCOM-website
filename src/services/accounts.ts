import "server-only";
import type { Types } from "mongoose";
import { User, Profile, UserPreferences, Session, AccountDeletionRequest, Notification, type UserDoc } from "@/models";
import type { Channel } from "@/lib/delivery";
import { sendSecurityNotice, sendWelcome } from "@/lib/delivery";
import { createSession, logSecurity, revokeAllSessions } from "@/lib/auth/session";
import { recordPasswordHistory } from "@/lib/security/password";

type ReqMeta = { ipPrefix: string | null; userAgent: string | null };

export const DELETION_GRACE_DAYS = 14;

/** Pending -> active after a successful registration OTP. */
export async function activateRegistration(userId: Types.ObjectId, channel: Channel, meta: ReqMeta) {
  const set: Record<string, unknown> = { status: "active" };
  if (channel === "email") set.emailVerified = true;
  else set.phoneVerified = true;
  // Unique partial indexes reject this if another account verified the same
  // contact in the meantime (race-safe "one verified contact per account").
  const res = await User.updateOne({ _id: userId, status: "pending" }, { $set: set, $unset: { pendingExpiresAt: 1 } });
  if (res.modifiedCount !== 1) return null;

  const user = await User.findById(userId).select("+passwordHash").lean<UserDoc>();
  if (!user) return null;
  await Promise.all([
    Profile.updateOne({ userId }, { $setOnInsert: { userId, displayName: user.fullName } }, { upsert: true }),
    UserPreferences.updateOne({ userId }, { $setOnInsert: { userId } }, { upsert: true }),
    recordPasswordHistory(userId, user.passwordHash),
  ]);
  await createSession(userId, { rememberMe: false, ...meta });
  await User.updateOne({ _id: userId }, { lastLoginAt: new Date() });
  await logSecurity("account_activated", { userId, ...meta });
  await logSecurity("password_set", { userId, ...meta });
  // Confirmation message; a delivery failure must not undo a successful sign-up.
  const to = channel === "email" ? user.email : user.phone;
  if (to) await sendWelcome(channel, to, user.fullName, user.username).catch((e) => console.error("[vcom] welcome delivery failed", (e as Error).message));
  return user;
}

/** Called after a successful login OTP. Restores accounts inside the deletion grace period. */
export async function completeLogin(userId: Types.ObjectId, rememberMe: boolean, meta: ReqMeta) {
  const user = await User.findById(userId).lean<UserDoc>();
  if (!user) return null;
  let restored = false;
  if (user.status === "pending_deletion" || user.status === "deactivated") {
    await AccountDeletionRequest.updateMany({ userId, status: "scheduled" }, { status: "cancelled" });
    await User.updateOne({ _id: userId }, { status: "active" });
    await logSecurity("account_restored", { userId, ...meta });
    restored = true;
  }

  // Suspicious-login heuristic: network prefix never seen on this account.
  const seenBefore = meta.ipPrefix ? await Session.exists({ userId, ipPrefix: meta.ipPrefix }) : true;
  const hadSessions = await Session.exists({ userId });

  await createSession(userId, { rememberMe, ...meta });
  await User.updateOne({ _id: userId }, { lastLoginAt: new Date() });
  await logSecurity("login_success", { userId, ...meta });

  if (hadSessions && !seenBefore) {
    await logSecurity("suspicious_login", { userId, ...meta });
    await Notification.create({ userId, type: "suspicious_activity", text: "New sign-in from a network we haven't seen before. If this wasn't you, change your password and sign out of all devices." });
    const ch: Channel | null = user.emailVerified ? "email" : user.phoneVerified ? "phone" : null;
    const to = ch === "email" ? user.email : user.phone;
    if (ch && to) {
      sendSecurityNotice(ch, to, "New sign-in to your VCOM account", "We noticed a sign-in from a new network. If this wasn't you, reset your password now.").catch(() => {});
    }
  } else {
    await Notification.create({ userId, type: "new_login", text: "New sign-in to your account." });
  }
  return { user, restored };
}

export async function scheduleDeletion(userId: Types.ObjectId, meta: ReqMeta) {
  const scheduledFor = new Date(Date.now() + DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000);
  await AccountDeletionRequest.create({ userId, scheduledFor });
  await User.updateOne({ _id: userId }, { status: "pending_deletion" });
  await revokeAllSessions(userId, "account_deletion");
  await logSecurity("account_deletion_requested", { userId, ...meta, meta: { scheduledFor } });
  return scheduledFor;
}
