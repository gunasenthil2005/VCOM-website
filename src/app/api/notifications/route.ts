import { z } from "zod";
import { Types } from "mongoose";
import { authedRoute, ok, parseJson } from "@/lib/api/handler";
import { objectIdSchema, paginationSchema } from "@/lib/validation/schemas";
import { Notification } from "@/models";
import { listNotifications, markRead, NOTIFICATION_CATEGORIES, unreadCount, type NotificationCategory } from "@/services/notifications";

export const runtime = "nodejs";

const categorySchema = z.enum(Object.keys(NOTIFICATION_CATEGORIES) as [NotificationCategory, ...NotificationCategory[]]);

/**
 * GET /api/notifications?category=all|follows|likes|comments|requests&cursor=&limit=
 * Your own social notifications, newest first, with the actor's current name and
 * uploaded picture. (Legacy: ?filter=unread|security returns the plain list.)
 */
export const GET = authedRoute(async ({ req, auth }) => {
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const { cursor, limit } = paginationSchema.parse(sp);
  if (sp.filter === "unread" || sp.filter === "security") {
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
  }
  const category = categorySchema.parse(sp.category ?? "all");
  const [list, unread] = await Promise.all([
    listNotifications(auth.user._id, { category, cursor, limit }),
    unreadCount(auth.user._id),
  ]);
  return ok({ ...list, unread });
});

const markSchema = z.object({ ids: z.array(objectIdSchema).max(100).optional(), all: z.boolean().optional() }).strict();

/** POST /api/notifications — mark some or all as read. userId in the filter prevents touching others' rows. */
export const POST = authedRoute(async ({ req, auth }) => {
  const { ids, all } = await parseJson(req, markSchema);
  const marked = await markRead(auth.user._id, all ? undefined : ids ?? []);
  return ok({ marked, unread: await unreadCount(auth.user._id) });
});
