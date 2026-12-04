import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/session";
import { AppShell } from "@/components/layout/app-shell";
import { Notification } from "@/models";

export const dynamic = "force-dynamic";

/** Authenticated layout: the session is validated server-side on every request. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const auth = await getAuth();
  if (!auth) redirect("/auth/login");
  const unread = await Notification.countDocuments({ userId: auth.user._id, readAt: null });
  return (
    <AppShell user={{ username: auth.user.username, fullName: auth.user.fullName }} unread={unread}>
      {children}
    </AppShell>
  );
}
