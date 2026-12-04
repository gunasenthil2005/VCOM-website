import type { Metadata } from "next";
import { requireAuth } from "@/lib/auth/session";
import { Notification } from "@/models";
import { NotificationsList } from "@/components/notifications/notifications-list";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const auth = await requireAuth();
  const rows = await Notification.find({ userId: auth.user._id }).sort({ _id: -1 }).limit(21).lean();
  const page = rows.slice(0, 20);
  return (
    <NotificationsList
      initial={page.map((n) => ({ id: String(n._id), type: n.type, text: n.text, read: !!n.readAt, createdAt: n.createdAt.toISOString() }))}
      initialCursor={rows.length > 20 ? String(page.at(-1)!._id) : null}
    />
  );
}
