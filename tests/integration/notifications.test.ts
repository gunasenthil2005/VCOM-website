import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { jar, jsonReq, noParams, sentOtps, startDb, stopDb } from "./helpers";

/**
 * Notifications, follows and follow requests with three real accounts against a
 * real (in-memory) MongoDB: only genuine events create notifications, each user
 * sees only their own, duplicates are impossible, and statuses persist.
 */
const PW = "amber falcon river garden";
type Route = typeof import("@/app/api/users/[id]/follow/route");
let register: typeof import("@/app/api/auth/register/route");
let verify: typeof import("@/app/api/auth/otp/verify/route");
let follow: Route;
let respond: typeof import("@/app/api/follow-requests/[id]/route");
let notes: typeof import("@/app/api/notifications/route");
let stream: typeof import("@/app/api/notifications/stream/route");
let prefs: typeof import("@/app/api/me/preferences/route");
let me: typeof import("@/app/api/me/route");
let avatar: typeof import("@/app/api/me/avatar/route");
let posts: typeof import("@/app/api/posts/route");
let like: typeof import("@/app/api/posts/[id]/like/route");
let comments: typeof import("@/app/api/posts/[id]/comments/route");
let logout: typeof import("@/app/api/auth/logout/route");
let M: typeof import("@/models");

const sessions = new Map<string, Map<string, string>>();
type Name = "asha" | "bilal" | "chen";
const ids = {} as Record<Name, string>;
function as(name: string) {
  jar.clear();
  for (const [k, v] of sessions.get(name)!) jar.set(k, v);
}

let ip = 10;
function req(path: string, method: string, body?: unknown, contentType = "application/json") {
  return new NextRequest(`http://localhost:3000${path}`, {
    method,
    headers: { "content-type": contentType, "x-forwarded-for": `192.0.2.${ip++ % 250}`, "user-agent": "Mozilla/5.0 (X11; Linux) Firefox/140.0" },
    body: (body === undefined ? undefined : body instanceof Uint8Array ? body : JSON.stringify(body)) as BodyInit | undefined,
  });
}
const p = <T extends Record<string, string>>(v: T) => ({ params: Promise.resolve(v) });
const json = async (r: Response) => (await r.json()) as { ok: boolean; data: any; error?: { message: string } }; // eslint-disable-line @typescript-eslint/no-explicit-any
const flush = () => new Promise((r) => setTimeout(r, 50));

async function signUp(name: Name, fullName: string) {
  jar.clear();
  const email = `${name}@example.com`;
  await register.POST(jsonReq("/api/auth/register", {
    fullName, username: name, contactType: "email", email, password: PW, confirmPassword: PW,
    dateOfBirth: "1998-05-05", acceptTerms: true, acceptPrivacy: true, captchaToken: "ok",
  }, `198.18.0.${ip++ % 250}`), noParams);
  await flush();
  const code = [...sentOtps].reverse().find((o) => o.to === email)!.code;
  expect((await verify.POST(jsonReq("/api/auth/otp/verify", { code }), noParams)).status).toBe(200);
  sessions.set(name, new Map(jar));
  const user = await M.User.findOne({ usernameLower: name }).lean();
  ids[name] = String(user!._id);
}

async function list(category = "all") {
  const r = await notes.GET(req(`/api/notifications?category=${category}&limit=50`, "GET"), noParams);
  expect(r.status).toBe(200);
  return (await json(r)).data as { items: Array<{ id: string; type: string; actor: { id: string; username: string; avatarUrl: string | null }; createdAt: string; preview: string | null; request: { id: string; status: string } | null; relationship: string; read: boolean }>; unread: number };
}

beforeAll(async () => {
  await startDb();
  register = await import("@/app/api/auth/register/route");
  verify = await import("@/app/api/auth/otp/verify/route");
  follow = await import("@/app/api/users/[id]/follow/route");
  respond = await import("@/app/api/follow-requests/[id]/route");
  notes = await import("@/app/api/notifications/route");
  stream = await import("@/app/api/notifications/stream/route");
  prefs = await import("@/app/api/me/preferences/route");
  me = await import("@/app/api/me/route");
  avatar = await import("@/app/api/me/avatar/route");
  posts = await import("@/app/api/posts/route");
  like = await import("@/app/api/posts/[id]/like/route");
  comments = await import("@/app/api/posts/[id]/comments/route");
  logout = await import("@/app/api/auth/logout/route");
  M = await import("@/models");
  await signUp("asha", "Asha Rao");
  await signUp("bilal", "Bilal Khan");
  await signUp("chen", "Chen Li");
}, 90_000);
afterAll(stopDb);

describe("a new account", () => {
  it("has no notifications at all — nothing sample or generated", async () => {
    as("chen");
    const data = await list();
    expect(data.items).toEqual([]);
    expect(data.unread).toBe(0);
    expect(await M.Notification.countDocuments({})).toBe(0);
  });
});

describe("following a public account", () => {
  it("follows at once, records the request, notifies once and updates both counts", async () => {
    as("asha");
    const r = await follow.POST(req(`/api/users/${ids.bilal}/follow`, "POST"), p({ id: ids.bilal }));
    expect((await json(r)).data.state).toBe("following");
    // repeat: no duplicate follower, request or notification
    await follow.POST(req(`/api/users/${ids.bilal}/follow`, "POST"), p({ id: ids.bilal }));
    expect(await M.Follower.countDocuments({ followerId: ids.asha, followingId: ids.bilal, status: "active" })).toBe(1);
    const fr = await M.FollowRequest.find({ senderId: ids.asha, receiverId: ids.bilal }).lean();
    expect(fr).toHaveLength(1);
    expect(fr[0]!.status).toBe("accepted");
    expect(fr[0]!.createdAt).toBeInstanceOf(Date);

    as("bilal");
    const data = await list("follows");
    expect(data.items).toHaveLength(1);
    expect(data.items[0]).toMatchObject({ type: "follow", actor: { id: ids.asha, username: "asha", avatarUrl: null }, relationship: "none", read: false });
    expect(data.unread).toBe(1);
    const mine = (await json(await me.GET(req("/api/me", "GET"), noParams))).data;
    expect(mine.stats.followers).toBe(1);
    as("asha");
    expect((await json(await me.GET(req("/api/me", "GET"), noParams))).data.stats.following).toBe(1);
  });

  it("can't follow yourself", async () => {
    as("asha");
    const r = await follow.POST(req(`/api/users/${ids.asha}/follow`, "POST"), p({ id: ids.asha }));
    expect(r.status).toBe(422);
  });

  it("unfollow removes the follow, its notification and the counts; following again notifies once", async () => {
    as("asha");
    expect((await json(await follow.DELETE(req(`/api/users/${ids.bilal}/follow`, "DELETE"), p({ id: ids.bilal })))).data.state).toBe("none");
    as("bilal");
    expect((await list("follows")).items).toHaveLength(0);
    expect((await json(await me.GET(req("/api/me", "GET"), noParams))).data.stats.followers).toBe(0);
    as("asha");
    await follow.POST(req(`/api/users/${ids.bilal}/follow`, "POST"), p({ id: ids.bilal }));
    as("bilal");
    expect((await list("follows")).items).toHaveLength(1);
  });
});

describe("follow requests to a private account", () => {
  let requestId = "";

  it("stores a pending request (sender, receiver, status, time) and notifies the receiver once", async () => {
    as("chen");
    expect((await prefs.PATCH(req("/api/me/preferences", "PATCH", { privacy: { isPrivate: true } }), noParams)).status).toBe(200);

    as("asha");
    const r = await json(await follow.POST(req(`/api/users/${ids.chen}/follow`, "POST"), p({ id: ids.chen })));
    expect(r.data.state).toBe("requested");
    await follow.POST(req(`/api/users/${ids.chen}/follow`, "POST"), p({ id: ids.chen })); // duplicate click
    const pending = await M.FollowRequest.find({ senderId: ids.asha, receiverId: ids.chen, status: "pending" }).lean();
    expect(pending).toHaveLength(1);
    expect(pending[0]!.createdAt).toBeInstanceOf(Date);
    requestId = String(pending[0]!._id);
    expect(await M.Follower.countDocuments({ followerId: ids.asha, followingId: ids.chen })).toBe(0);
    expect((await json(await follow.GET(req(`/api/users/${ids.chen}/follow`, "GET"), p({ id: ids.chen })))).data.state).toBe("requested");

    as("chen");
    const data = await list("requests");
    expect(data.items).toHaveLength(1);
    expect(data.items[0]).toMatchObject({ type: "follow_request", actor: { username: "asha" }, request: { id: requestId, status: "pending" } });
  });

  it("only the receiver can answer", async () => {
    as("bilal");
    const r = await respond.POST(req(`/api/follow-requests/${requestId}`, "POST", { action: "accept" }), p({ id: requestId }));
    expect(r.status).toBe(404);
    as("asha");
    expect((await respond.POST(req(`/api/follow-requests/${requestId}`, "POST", { action: "accept" }), p({ id: requestId }))).status).toBe(404);
  });

  it("accept updates the status, starts the follow, updates counts and tells the sender", async () => {
    as("chen");
    const r = await json(await respond.POST(req(`/api/follow-requests/${requestId}`, "POST", { action: "accept" }), p({ id: requestId })));
    expect(r.data.status).toBe("accepted");
    const doc = await M.FollowRequest.findById(requestId).lean();
    expect(doc!.status).toBe("accepted");
    expect(doc!.respondedAt).toBeInstanceOf(Date);
    expect(await M.Follower.countDocuments({ followerId: ids.asha, followingId: ids.chen, status: "active" })).toBe(1);
    expect((await json(await me.GET(req("/api/me", "GET"), noParams))).data.stats.followers).toBe(1);
    // answering twice is refused, and the status persists
    expect((await respond.POST(req(`/api/follow-requests/${requestId}`, "POST", { action: "reject" }), p({ id: requestId }))).status).toBe(409);
    expect((await list("requests")).items[0]!.request).toEqual({ id: requestId, status: "accepted" });

    as("asha");
    const accepted = (await list("follows")).items.find((i) => i.type === "follow_accepted");
    expect(accepted).toMatchObject({ actor: { username: "chen" }, relationship: "following" });
    expect((await json(await me.GET(req("/api/me", "GET"), noParams))).data.stats.following).toBe(2);
  });

  it("reject updates the status and creates no follow; withdrawing removes the request notification", async () => {
    as("bilal");
    await follow.POST(req(`/api/users/${ids.chen}/follow`, "POST"), p({ id: ids.chen }));
    const first = await M.FollowRequest.findOne({ senderId: ids.bilal, receiverId: ids.chen, status: "pending" }).lean();
    as("chen");
    const r = await json(await respond.POST(req(`/api/follow-requests/${first!._id}`, "POST", { action: "reject" }), p({ id: String(first!._id) })));
    expect(r.data.status).toBe("rejected");
    expect(await M.Follower.countDocuments({ followerId: ids.bilal, followingId: ids.chen })).toBe(0);

    // a new request is allowed after a rejection, and can be withdrawn
    as("bilal");
    await follow.POST(req(`/api/users/${ids.chen}/follow`, "POST"), p({ id: ids.chen }));
    as("chen");
    expect((await list("requests")).items.filter((i) => i.request?.status === "pending")).toHaveLength(1);
    as("bilal");
    await follow.DELETE(req(`/api/users/${ids.chen}/follow`, "DELETE"), p({ id: ids.chen }));
    expect(await M.FollowRequest.countDocuments({ senderId: ids.bilal, receiverId: ids.chen, status: "cancelled" })).toBe(1);
    as("chen");
    const statuses = (await list("requests")).items.map((i) => i.request?.status).sort();
    expect(statuses).toEqual(["accepted", "rejected"]); // withdrawn one is gone
  });

  it("statuses survive logging out and back in", async () => {
    as("chen");
    await logout.POST(req("/api/auth/logout", "POST", {}), noParams);
    expect((await notes.GET(req("/api/notifications", "GET"), noParams)).status).toBe(401);
    const docs = await M.FollowRequest.find({ receiverId: ids.chen }).select("status").lean();
    expect(docs.map((d) => d.status).sort()).toEqual(["accepted", "cancelled", "rejected"]);
  });
});

describe("likes and comments", () => {
  let postId = "";
  it("a like notifies the author once, with the post text; unlike removes it", async () => {
    as("bilal");
    const created = await json(await posts.POST(req("/api/posts", "POST", { caption: "Sunrise over the hills this morning" }), noParams));
    postId = created.data.post.id;
    as("asha");
    await like.POST(req(`/api/posts/${postId}/like`, "POST"), p({ id: postId }));
    await like.POST(req(`/api/posts/${postId}/like`, "POST"), p({ id: postId })); // double tap
    as("bilal");
    let likes = (await list("likes")).items;
    expect(likes).toHaveLength(1);
    expect(likes[0]).toMatchObject({ type: "like", actor: { username: "asha" }, preview: "Sunrise over the hills this morning" });
    as("asha");
    await like.DELETE(req(`/api/posts/${postId}/like`, "DELETE"), p({ id: postId }));
    as("bilal");
    expect((await list("likes")).items).toHaveLength(0);
    as("asha");
    await like.POST(req(`/api/posts/${postId}/like`, "POST"), p({ id: postId }));
    as("bilal");
    likes = (await list("likes")).items;
    expect(likes).toHaveLength(1);
  });

  it("a comment notifies the author with the comment text", async () => {
    as("asha");
    expect((await comments.POST(req(`/api/posts/${postId}/comments`, "POST", { body: "What a view! Where is this?" }), p({ id: postId }))).status).toBe(201);
    as("bilal");
    const c = (await list("comments")).items;
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ type: "comment", actor: { username: "asha" }, preview: "What a view! Where is this?" });
  });

  it("your own likes don't notify you", async () => {
    as("bilal");
    await like.POST(req(`/api/posts/${postId}/like`, "POST"), p({ id: postId }));
    expect((await list("likes")).items.every((i) => i.actor.username !== "bilal")).toBe(true);
  });
});

describe("the list", () => {
  it("is newest first, by stored time, and only ever yours", async () => {
    as("bilal");
    const all = (await list()).items;
    const times = all.map((i) => new Date(i.createdAt).getTime());
    expect([...times].sort((a, b) => b - a)).toEqual(times);
    const own = await M.Notification.find({ userId: ids.bilal }).select("_id").lean();
    expect(all.every((i) => own.some((o) => String(o._id) === i.id))).toBe(true);
    as("asha");
    const ashas = (await list()).items.map((i) => i.id);
    expect(ashas.some((id) => all.some((b) => b.id === id))).toBe(false);
  });

  it("shows an actor's uploaded picture only, and the new one after a change", async () => {
    as("asha");
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(64).fill(1)]);
    const up = await json(await avatar.PUT(req("/api/me/avatar", "PUT", png, "image/png"), noParams));
    as("bilal");
    const fromAsha = (await list()).items.filter((i) => i.actor.username === "asha");
    expect(fromAsha.length).toBeGreaterThan(0);
    expect(fromAsha.every((i) => i.actor.avatarUrl === up.data.me.avatarUrl)).toBe(true);
    as("asha");
    await avatar.DELETE(req("/api/me/avatar", "DELETE"), noParams);
    as("bilal");
    expect((await list()).items.filter((i) => i.actor.username === "asha").every((i) => i.actor.avatarUrl === null)).toBe(true);
  });

  it("marking all read clears the unread count", async () => {
    as("bilal");
    expect((await list()).unread).toBeGreaterThan(0);
    const r = await json(await notes.POST(req("/api/notifications", "POST", { all: true }), noParams));
    expect(r.data.unread).toBe(0);
    expect((await list()).items.every((i) => i.read)).toBe(true);
  });

  it("rejects unknown categories", async () => {
    as("bilal");
    expect((await notes.GET(req("/api/notifications?category=random", "GET"), noParams)).status).toBe(422);
  });
});

describe("live stream", () => {
  it("requires sign-in", async () => {
    jar.clear();
    expect((await stream.GET(req("/api/notifications/stream", "GET"), noParams)).status).toBe(401);
  });

  it("sends the unread count straight away and again when a new notification arrives", async () => {
    as("bilal");
    const ac = new AbortController();
    const r = await stream.GET(new NextRequest("http://localhost:3000/api/notifications/stream", { signal: ac.signal, headers: { "user-agent": "vitest" } }), noParams);
    expect(r.headers.get("content-type")).toContain("text/event-stream");
    const reader = r.body!.getReader();
    const dec = new TextDecoder();
    let text = "";
    const readUntil = async (needle: RegExp) => {
      const deadline = Date.now() + 8000;
      while (!needle.test(text) && Date.now() < deadline) text += dec.decode((await reader.read()).value ?? new Uint8Array());
      return needle.test(text);
    };
    expect(await readUntil(/event: notifications\ndata: \{"unread":0\}/)).toBe(true);

    // another user acts: the open stream reports it without a refresh
    // (chen signed out in an earlier test, so this goes through the same service the route uses)
    const chen = (await M.User.findById(ids.chen).lean())!;
    const { followUser } = await import("@/services/follows");
    await followUser({ _id: chen._id, username: chen.username }, ids.bilal);
    expect(await readUntil(/data: \{"unread":1\}/)).toBe(true);
    ac.abort();
    await reader.cancel().catch(() => {});
  }, 20_000);
});
