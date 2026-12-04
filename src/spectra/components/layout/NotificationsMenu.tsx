"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NotificationItem } from "@/spectra/components/notifications/NotificationItem";
import { notifications } from "@/spectra/lib/data";

export function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
          setOpen((o) => !o);
          setSeen(true);
        }}
        className="relative grid h-11 w-11 place-items-center rounded-full bg-white/[0.05] text-white/80 ring-1 ring-white/[0.08] transition hover:bg-white/[0.1] hover:text-white"
      >
        <Bell className="h-5 w-5" />
        {!seen && (
          <span className="absolute right-2 top-2 grid h-4 min-w-4 place-items-center rounded-full bg-hot-pink px-1 text-[9px] font-bold text-white ring-2 ring-ink-950">
            {notifications.length}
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
              <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold text-accent-soft">{notifications.length} new</span>
            </div>
            <div className="max-h-[60vh] overflow-y-auto">
              {notifications.slice(0, 5).map((n) => (
                <NotificationItem key={n.id} notification={n} compact onNavigate={() => setOpen(false)} />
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
