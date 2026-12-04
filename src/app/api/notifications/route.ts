import { z } from "zod";
import { Types } from "mongoose";
import { authedRoute, ok, parseJson } from "@/lib/api/handler";
import { objectIdSchema, paginationSchema } from "@/lib/validation/schemas";
import { Notification } from "@/models";

export const runtime = "nodejs";

/** GET /api/notifications?cursor=&limit=&filter=unread|security — own notifications only. */
export const GET = authedRoute(async ({ req, auth }) => {
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const { cursor, limit } = paginationSchema.parse(sp);
  const filter: Record<string, unknown> = { userId: auth.user._id };
  if (sp.filter === "unread") filter.readAt = null;
  if (sp.filter === "security") filter.type = { $in: ["password_changed", "new_login", "suspicious_activity"] };
  if (cursor) filter._id = { $lt: new Types.ObjectId(cursor) };
  const rows = await Notification.find(filter).sort({ _id: -1 }).limit(limit + 1).lean();
  const page = rows.slice(0, limit);
  return ok({
    items: page.map((n) => ({ id: String(n._id), type: n.type, text: n.text, read: !!n.readAt, createdAt: n.createdAt })),
    nextCursor: rows.length > limit ? String(page.at(-1)!._id) : null,
    unread: await Notification.countDocuments({ userId: auth.user._id, readAt: null }),
  });
});

const markSchema = z.object({ ids: z.array(objectIdSchema).max(100).optional(), all: z.boolean().optional() }).strict();

/** POST /api/notifications — mark some or all as read. userId in the filter prevents touching others' rows. */
export const POST = authedRoute(async ({ req, auth }) => {
  const { ids, all } = await parseJson(req, markSchema);
  const filter: Record<string, unknown> = { userId: auth.user._id, readAt: null };
  if (!all) filter._id = { $in: ids ?? [] };
  const r = await Notification.updateMany(filter, { readAt: new Date() });
  return ok({ marked: r.modifiedCount });
});
