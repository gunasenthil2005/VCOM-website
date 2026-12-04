"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import type { AppNotification } from "@/spectra/types";
import { notifications } from "@/spectra/lib/data";
import { cn } from "@/spectra/lib/utils";
import { NotificationItem } from "@/spectra/components/notifications/NotificationItem";

const FILTERS: Array<{ id: "all" | AppNotification["type"]; label: string }> = [
  { id: "all", label: "All" },
  { id: "upload", label: "New videos" },
  { id: "follow", label: "Follows" },
  { id: "like", label: "Likes" },
  { id: "comment", label: "Comments" },
];

export default function NotificationsPage() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const list = filter === "all" ? notifications : notifications.filter((n) => n.type === filter);
  const today = list.filter((n) => n.hoursAgo < 24);
  const earlier = list.filter((n) => n.hoursAgo >= 24);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Notifications</h1>
      <div className="scrollbar-none mt-5 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition",
              filter === f.id ? "bg-brand text-white" : "bg-white/[0.05] text-white/60 ring-1 ring-white/10 hover:text-white"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <motion.div key={filter} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-6">
        {[
          { label: "Today", items: today },
          { label: "Earlier", items: earlier },
        ].map(
          (group) =>
            group.items.length > 0 && (
              <section key={group.label}>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-white/40">{group.label}</p>
                <div className="divide-y divide-white/[0.05] overflow-hidden rounded-2xl bg-ink-850/70 ring-1 ring-white/[0.06]">
                  {group.items.map((n) => (
                    <NotificationItem key={n.id} notification={n} />
                  ))}
                </div>
              </section>
            )
        )}
        {list.length === 0 && <p className="py-12 text-center text-sm text-white/50">Nothing here yet.</p>}
      </motion.div>
    </div>
  );
}
