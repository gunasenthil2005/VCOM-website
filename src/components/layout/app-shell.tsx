"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home, Compass, Search, LayoutGrid, Users, MessagesSquare, PlusSquare, Bell, Mail, Bookmark, User, Settings, LogOut,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { api } from "@/lib/client/api";
import { SessionWatcher } from "./session-watcher";

const NAV = [
  { href: "/home", label: "Home", icon: Home, mobile: true },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/search", label: "Search", icon: Search, mobile: true },
  { href: "/discover", label: "Categories", icon: LayoutGrid },
  { href: "/communities", label: "Communities", icon: Users, mobile: true },
  { href: "/threads", label: "Threads", icon: MessagesSquare },
  { href: "/create", label: "Create post", icon: PlusSquare, mobile: true },
  { href: "/notifications", label: "Notifications", icon: Bell, badge: true },
  { href: "/messages", label: "Messages", icon: Mail },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
] as const;

export function AppShell({ user, unread, children, aside }: {
  user: { username: string; fullName: string };
  unread: number;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const active = (href: string) => path === href || path.startsWith(`${href}/`);

  async function logout() {
    await api("/api/auth/logout", { body: {} });
    router.replace("/auth/login");
  }

  const item = (href: string, label: string, Icon: React.ComponentType<{ className?: string }>, badge?: number) => (
    <Link
      key={href}
      href={href}
      aria-current={active(href) ? "page" : undefined}
      className="flex items-center gap-4 rounded-[var(--radius-control)] px-3 py-2.5 text-lg text-[var(--fg-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--fg)] aria-[current=page]:font-bold aria-[current=page]:text-[var(--fg)]"
    >
      <span className="relative">
        <Icon className="size-6" aria-hidden />
        {!!badge && <span className="absolute -top-1.5 -right-2 min-w-5 rounded-full bg-bloom px-1 text-center text-xs font-bold text-white">{badge > 99 ? "99+" : badge}</span>}
      </span>
      <span>{label}{!!badge && <span className="sr-only">, {badge} unread</span>}</span>
    </Link>
  );

  return (
    <div className="mx-auto flex min-h-dvh max-w-[90rem]">
      <SessionWatcher />
      <nav aria-label="Main" className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1 border-r border-[var(--line)] px-3 py-5 md:flex xl:w-72">
        <Link href="/home" className="mb-6 px-3" aria-label="VCOM home"><Logo /></Link>
        {NAV.map((n) => item(n.href, n.label, n.icon, "badge" in n ? unread : undefined))}
        <div className="mt-auto flex flex-col gap-1 border-t border-[var(--line)] pt-3">
          {item(`/profile/${user.username}`, "Profile", User)}
          {item("/settings/security", "Settings", Settings)}
          <button onClick={logout} className="flex items-center gap-4 rounded-[var(--radius-control)] px-3 py-2.5 text-lg text-[var(--fg-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--fg)]">
            <LogOut className="size-6" aria-hidden />Log out
          </button>
        </div>
      </nav>

      <main id="main" className="min-w-0 flex-1 px-4 pt-4 pb-24 sm:px-6 md:pb-8">{children}</main>

      {aside && <aside aria-label="Suggestions" className="sticky top-0 hidden h-dvh w-80 shrink-0 overflow-y-auto border-l border-[var(--line)] p-5 lg:block">{aside}</aside>}

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-[var(--z-nav)] flex justify-around border-t border-[var(--line)] bg-[var(--bg)]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {NAV.filter((n) => "mobile" in n).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
            className="flex min-h-14 min-w-14 flex-col items-center justify-center gap-0.5 text-xs text-[var(--fg-muted)] aria-[current=page]:text-signal">
            <Icon className="size-6" aria-hidden />{label.split(" ")[0]}
          </Link>
        ))}
        <Link href="/notifications" aria-current={active("/notifications") ? "page" : undefined}
          className="relative flex min-h-14 min-w-14 flex-col items-center justify-center gap-0.5 text-xs text-[var(--fg-muted)] aria-[current=page]:text-signal">
          <Bell className="size-6" aria-hidden />Alerts
          {unread > 0 && <span className="absolute top-1.5 right-2.5 size-2.5 rounded-full bg-bloom" aria-label={`${unread} unread`} />}
        </Link>
      </nav>
    </div>
  );
}
