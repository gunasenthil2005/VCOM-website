import "server-only";
import type { Types } from "mongoose";
import {
  Follower, Post, Profile, ProfileImage, SecurityLog, Session, User, UserPreferences, type UserDoc,
} from "@/models";

/**
 * Everything the profile and settings screens show, read live from MongoDB for
 * the signed-in user only (callers pass the session's own user id).
 * Counts are computed with countDocuments every time, so they always match the
 * underlying followers / posts collections (no cached or made-up numbers).
 */

/** Deterministic initials avatar (no external placeholder images). */
export function initialsAvatar(name: string): string {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#3b82f6"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="Arial, sans-serif" font-size="38" font-weight="700" fill="#fff">${initials.replace(/[<>&"']/g, "")}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export type MeSummary = { id: string; username: string; fullName: string; avatarUrl: string };

/** Small identity object used across the signed-in UI (top bar, greeting, profile). */
export async function getMeSummary(userId: Types.ObjectId): Promise<MeSummary | null> {
  const [user, profile] = await Promise.all([
    User.findById(userId).select("username fullName").lean<UserDoc>(),
    Profile.findOne({ userId }).select("displayName avatarUrl").lean(),
  ]);
  if (!user) return null;
  const name = profile?.displayName || user.fullName;
  return { id: String(user._id), username: user.username, fullName: name, avatarUrl: profile?.avatarUrl || initialsAvatar(name) };
}

const ACTIVITY_EVENTS = [
  "account_activated", "password_set", "password_changed", "password_reset", "login_success", "logout",
  "logout_all", "session_revoked", "suspicious_login", "profile_updated", "username_changed", "avatar_updated",
  "preferences_updated", "account_restored",
] as const;

export async function getMyProfile(userId: Types.ObjectId, currentSessionId: Types.ObjectId) {
  const now = new Date();
  const [summary, user, profile, prefs, followers, following, posts, sessions, activity, lastLogin] = await Promise.all([
    getMeSummary(userId),
    User.findById(userId).select("email emailVerified phone phoneVerified createdAt passwordChangedAt lastLoginAt status").lean<UserDoc>(),
    Profile.findOne({ userId }).lean(),
    UserPreferences.findOne({ userId }).lean(),
    Follower.countDocuments({ followingId: userId, status: "active" }),
    Follower.countDocuments({ followerId: userId, status: "active" }),
    Post.countDocuments({ authorId: userId, deletedAt: null }),
    Session.find({ userId, revokedAt: null, absoluteExpiresAt: { $gt: now }, idleExpiresAt: { $gt: now } })
      .sort({ lastSeenAt: -1 }).limit(50).lean(),
    SecurityLog.find({ userId, event: { $in: ACTIVITY_EVENTS } }).sort({ createdAt: -1 }).limit(100).lean(),
    SecurityLog.findOne({ userId, event: "login_success" }).sort({ createdAt: -1 }).lean(),
  ]);
  if (!summary || !user) return null;

  return {
    ...summary,
    bio: profile?.bio ?? "",
    hasCustomAvatar: Boolean(profile?.avatarUrl),
    account: {
      email: user.email ?? null,
      emailVerified: !!user.emailVerified,
      phone: user.phone ?? null,
      phoneVerified: !!user.phoneVerified,
      createdAt: (user as unknown as { createdAt: Date }).createdAt,
      passwordChangedAt: user.passwordChangedAt ?? null,
      lastLoginAt: user.lastLoginAt ?? lastLogin?.createdAt ?? null,
    },
    stats: { followers, following, posts },
    privacy: { isPrivate: !!profile?.isPrivate, showInterests: profile?.showInterests !== false },
    preferences: {
      messagePermission: prefs?.messagePermission ?? "following",
      personalizedRecommendations: prefs?.personalizedRecommendations !== false,
      saveSearchHistory: prefs?.saveSearchHistory !== false,
      notify: {
        follows: prefs?.notify?.follows !== false,
        likes: prefs?.notify?.likes !== false,
        comments: prefs?.notify?.comments !== false,
        messages: prefs?.notify?.messages !== false,
        community: prefs?.notify?.community !== false,
      },
    },
    sessions: sessions.map((s) => ({
      id: String(s._id),
      current: String(s._id) === String(currentSessionId),
      browser: s.device?.browser ?? "Unknown browser",
      os: s.device?.os ?? "Unknown OS",
      type: s.device?.type ?? "desktop",
      ipPrefix: s.ipPrefix ?? null,
      signedInAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      rememberMe: !!s.rememberMe,
    })),
    activity: activity.map((a) => ({
      id: String((a as unknown as { _id: Types.ObjectId })._id),
      event: a.event,
      at: a.createdAt,
      ipPrefix: a.ipPrefix ?? null,
      device: describeUa(a.userAgent ?? null),
    })),
  };
}

export type MyProfile = NonNullable<Awaited<ReturnType<typeof getMyProfile>>>;

function describeUa(ua: string | null): string | null {
  if (!ua) return null;
  const b = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const o = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return o ? `${b} on ${o}` : b;
}

/** Sends a notification only if the recipient's preferences allow that kind. */
export async function notificationAllowed(userId: Types.ObjectId, kind: "follows" | "likes" | "comments" | "messages" | "community") {
  const prefs = await UserPreferences.findOne({ userId }).select("notify").lean();
  return prefs?.notify?.[kind] !== false;
}

export async function deleteProfileImage(userId: Types.ObjectId) {
  await ProfileImage.deleteOne({ userId });
}
