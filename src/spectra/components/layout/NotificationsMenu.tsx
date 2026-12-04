"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { NotificationView } from "@/services/notifications";
import { NotificationItem } from "@/spectra/components/notifications/NotificationItem";
import { useNotifications } from "@/spectra/context/Notifications";

export function NotificationsMenu() {
  const { unread, version, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationView[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?category=all&limit=5", { cache: "no-store", headers: { Accept: "application/json" } });
      const json = await res.json();
      if (!json?.ok) throw new Error();
      setItems(json.data.items);
      setFailed(false);
      if (json.data.unread > 0) void markAllRead();
    } catch {
      setFailed(true);
    }
  }, [markAllRead]);

  useEffect(() => {
    if (open) void load();
  }, [open, version, load]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => {
          if (!open) setNewCount(unread);
          setOpen((o) => !o);
        }}
        className="relative grid h-11 w-11 place-items-center rounded-full bg-white/[0.05] text-white/80 ring-1 ring-white/[0.08] transition hover:bg-white/[0.1] hover:text-white"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute right-2 top-2 grid h-4 min-w-4 place-items-center rounded-full bg-hot-pink px-1 text-[9px] font-bold text-white ring-2 ring-ink-950">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="glass absolute right-0 top-[calc(100%+8px)] z-50 w-[min(92vw,380px)] rounded-2xl p-2 shadow-2xl ring-1 ring-white/10"
          >
            <div className="flex items-center justify-between px-2 py-2">
              <p className="font-display text-sm font-semibold text-white">Notifications</p>
              {newCount > 0 && <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold text-accent-soft">{newCount} new</span>}
            </div>
            <div className="max-h-[60vh] overflow-y-auto">
              {items === null && !failed && <p className="px-2 py-6 text-center text-xs text-white/50">Loading…</p>}
              {failed && (
                <p role="alert" className="px-2 py-6 text-center text-xs text-white/60">
                  Couldn&apos;t load notifications.{" "}
                  <button type="button" onClick={load} className="font-semibold text-accent-soft hover:underline">Try again</button>
                </p>
              )}
              {items?.length === 0 && <p className="px-2 py-6 text-center text-xs text-white/50">No notifications yet.</p>}
              {items?.map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  compact
                  onNavigate={() => setOpen(false)}
                  onChange={(next) => setItems((prev) => prev?.map((p) => (p.id === next.id ? next : p)) ?? null)}
                />
              ))}
            </div>
            <Link
              href="/notifications"
              onClick={() => setOpen(false)}
              className="mt-1 block rounded-xl p-2.5 text-center text-sm font-semibold text-accent-soft hover:bg-accent/10"
            >
              View all notifications
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
