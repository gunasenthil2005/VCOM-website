import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { jar, jsonReq, noParams, sentOtps, startDb, stopDb } from "./helpers";

/**
 * Profile & account management against a real (in-memory) MongoDB:
 * real data only, edits persist in place, username uniqueness, picture stored
 * in MongoDB, live counts, preferences, and logout ends the session.
 */
const PW = "violet harbor tractor ninety";
let register: typeof import("@/app/api/auth/register/route");
let verify: typeof import("@/app/api/auth/otp/verify/route");
let me: typeof import("@/app/api/me/route");
let avatar: typeof import("@/app/api/me/avatar/route");
let avatarGet: typeof import("@/app/api/users/[id]/avatar/route");
let prefs: typeof import("@/app/api/me/preferences/route");
let logoutRoute: typeof import("@/app/api/auth/logout/route");
let pwRoute: typeof import("@/app/api/account/password/route");
let models: typeof import("@/models");

const flush = () => new Promise((r) => setTimeout(r, 50));
let ip = 40;
function req(path: string, method: string, body?: unknown, contentType = "application/json") {
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers: { "content-type": contentType, "x-forwarded-for": `198.51.100.${ip++}`, "user-agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/150.0" },
    body: (body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body)) as BodyInit | undefined,
  });
}

async function signUp(username: string, email: string) {
  jar.clear();
  await register.POST(jsonReq("/api/auth/register", {
    fullName: "Priya Sharma", username, contactType: "email", email, password: PW, confirmPassword: PW,
    dateOfBirth: "1999-02-02", acceptTerms: true, acceptPrivacy: true, captchaToken: "ok",
  }, `203.0.113.${ip++}`), noParams);
  await flush();
  const code = [...sentOtps].reverse().find((o) => o.to === email)!.code;
  const v = await verify.POST(jsonReq("/api/auth/otp/verify", { code }), noParams);
  expect(v.status).toBe(200);
}

beforeAll(async () => {
  await startDb();
  register = await import("@/app/api/auth/register/route");
  verify = await import("@/app/api/auth/otp/verify/route");
  me = await import("@/app/api/me/route");
  avatar = await import("@/app/api/me/avatar/route");
  avatarGet = await import("@/app/api/users/[id]/avatar/route");
  prefs = await import("@/app/api/me/preferences/route");
  logoutRoute = await import("@/app/api/auth/logout/route");
  pwRoute = await import("@/app/api/account/password/route");
  models = await import("@/models");
  await signUp("other_user", "other@example.com"); // second account for uniqueness checks
  await signUp("priya_s", "priya@example.com"); // the signed-in user for the rest
}, 60_000);
afterAll(stopDb);

describe("GET /api/me", () => {
  it("returns the real signed-in account, zero counts, sessions and activity", async () => {
    const r = await me.GET(req("/api/me", "GET"), noParams);
    expect(r.status).toBe(200);
    const d = (await r.json()).data;
    expect(d.username).toBe("priya_s");
    expect(d.fullName).toBe("Priya Sharma");
    expect(d.id).toMatch(/^[a-f0-9]{24}$/);
    expect(d.account.email).toBe("priya@example.com");
    expect(d.account.createdAt).toBeTruthy();
    expect(d.account.lastLoginAt).toBeTruthy();
    expect(d.stats).toEqual({ followers: 0, following: 0, posts: 0 });
    expect(d.sessions).toHaveLength(1);
    expect(d.sessions[0].current).toBe(true);
    const events = d.activity.map((a: { event: string }) => a.event);
    expect(events).toContain("account_activated");
    expect(events).toContain("password_set");
    expect(JSON.stringify(d)).not.toContain(PW); // never any password material
    expect(JSON.stringify(d)).not.toMatch(/argon2/);
  });

  it("counts are live from the database", async () => {
    const { Types } = await import("mongoose");
    const userId = new Types.ObjectId((await (await me.GET(req("/api/me", "GET"), noParams)).json()).data.id);
    const other = await models.User.findOne({ usernameLower: "other_user" }).lean();
    await models.Follower.create({ followerId: other!._id, followingId: userId });
    await models.Follower.create({ followerId: userId, followingId: other!._id });
    await models.Post.create({ authorId: userId, kind: "text", caption: "hello" });
    await models.Post.create({ authorId: userId, kind: "text", caption: "gone", deletedAt: new Date() });
    const d = (await (await me.GET(req("/api/me", "GET"), noParams)).json()).data;
    expect(d.stats).toEqual({ followers: 1, following: 1, posts: 1 });
  });
});

describe("PATCH /api/me", () => {
  it("updates name, username and bio in place without a new user record", async () => {
    const before = await models.User.countDocuments();
    const id = (await (await me.GET(req("/api/me", "GET"), noParams)).json()).data.id;
    const r = await me.PATCH(req("/api/me", "PATCH", { fullName: "Priya S.", username: "Priya_Codes", bio: "Builder" }), noParams);
    expect(r.status).toBe(200);
    const d = (await r.json()).data;
    expect(d).toMatchObject({ id, username: "Priya_Codes", fullName: "Priya S.", bio: "Builder" });
    expect(await models.User.countDocuments()).toBe(before);
    const u = await models.User.findById(id).lean();
    expect(u!.usernameLower).toBe("priya_codes");
    expect(d.activity.map((a: { event: string }) => a.event)).toContain("username_changed");
  });

  it("rejects a username that another account uses (case-insensitive)", async () => {
    const r = await me.PATCH(req("/api/me", "PATCH", { username: "OTHER_USER" }), noParams);
    expect(r.status).toBe(409);
  });

  it("rejects unknown fields (no mass assignment of role, _id, etc.)", async () => {
    const r = await me.PATCH(req("/api/me", "PATCH", { role: "admin" }), noParams);
    expect(r.status).toBe(422);
  });
});

describe("profile picture", () => {
  const PNG = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));

  it("stores the image in MongoDB and serves it back", async () => {
    const r = await avatar.PUT(req("/api/me/avatar", "PUT", PNG, "image/png"), noParams);
    expect(r.status).toBe(200);
    const { me: m } = (await r.json()).data;
    expect(m.avatarUrl).toMatch(/^\/api\/users\/[a-f0-9]{24}\/avatar\?v=\d+$/);
    expect(await models.ProfileImage.countDocuments({ userId: m.id })).toBe(1);
    const g = await avatarGet.GET(req(`/api/users/${m.id}/avatar`, "GET"), { params: Promise.resolve({ id: m.id }) });
    expect(g.status).toBe(200);
    expect(g.headers.get("content-type")).toBe("image/png");
    expect(Buffer.from(await g.arrayBuffer()).equals(Buffer.from(PNG))).toBe(true);
  });

  it("replaces rather than duplicates on re-upload", async () => {
    await avatar.PUT(req("/api/me/avatar", "PUT", PNG, "image/png"), noParams);
    expect(await models.ProfileImage.countDocuments()).toBe(1);
  });

  it("rejects files that aren't real images, whatever the declared type", async () => {
    const r = await avatar.PUT(req("/api/me/avatar", "PUT", new TextEncoder().encode("<script>alert(1)</script>"), "image/png"), noParams);
    expect(r.status).toBe(422);
  });
});

describe("preferences", () => {
  it("saves privacy and notification settings", async () => {
    const r = await prefs.PATCH(req("/api/me/preferences", "PATCH", { privacy: { isPrivate: true }, preferences: { notify: { likes: false }, messagePermission: "nobody" } }), noParams);
    expect(r.status).toBe(200);
    const d = (await r.json()).data;
    expect(d.privacy.isPrivate).toBe(true);
    expect(d.preferences.notify.likes).toBe(false);
    expect(d.preferences.notify.comments).toBe(true);
    expect(d.preferences.messagePermission).toBe("nobody");
  });
});

describe("change password", () => {
  const NEW_PW = "copper lantern meadow seventy";
  it("rejects a wrong current password and changes nothing", async () => {
    const before = await models.User.findOne({ email: "priya@example.com" }).select("+passwordHash").lean();
    const r = await pwRoute.POST(req("/api/account/password", "POST", { currentPassword: "wrong words entirely here", password: NEW_PW, confirmPassword: NEW_PW }), noParams);
    expect(r.status).toBe(422);
    const after = await models.User.findOne({ email: "priya@example.com" }).select("+passwordHash").lean();
    expect(after!.passwordHash).toBe(before!.passwordHash);
  });

  it("changes the password, updates passwordChangedAt and logs it without the password", async () => {
    const r = await pwRoute.POST(req("/api/account/password", "POST", { currentPassword: PW, password: NEW_PW, confirmPassword: NEW_PW }), noParams);
    expect(r.status).toBe(200);
    const body = await (await me.GET(req("/api/me", "GET"), noParams)).json();
    expect(body.data.activity.map((a: { event: string }) => a.event)).toContain("password_changed");
    expect(new Date(body.data.account.passwordChangedAt).getTime()).toBeGreaterThan(Date.now() - 60_000);
    const logs = JSON.stringify(await models.SecurityLog.find({}).lean());
    expect(logs).not.toContain(NEW_PW);
    expect(logs).not.toContain(PW);
  });
});

describe("logout", () => {
  it("ends the session, records it, and blocks further access", async () => {
    const userId = (await (await me.GET(req("/api/me", "GET"), noParams)).json()).data.id;
    const r = await logoutRoute.POST(req("/api/auth/logout", "POST", {}), noParams);
    expect(r.status).toBe(200);
    const after = await me.GET(req("/api/me", "GET"), noParams);
    expect(after.status).toBe(401);
    expect(await models.SecurityLog.exists({ userId, event: "logout" })).toBeTruthy();
    expect(await models.Session.countDocuments({ userId, revokedAt: null })).toBe(0);
  });
});
