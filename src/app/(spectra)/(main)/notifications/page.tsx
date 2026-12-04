"use client";

import { motion } from "framer-motion";
import { Bell, Heart, MessageCircle, UserPlus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { NotificationCategory, NotificationView } from "@/services/notifications";
import { cn } from "@/spectra/lib/utils";
import { groupByDay } from "@/spectra/lib/notificationTime";
import { useNotifications } from "@/spectra/context/Notifications";
import { NotificationItem } from "@/spectra/components/notifications/NotificationItem";

const FILTERS: Array<{ id: NotificationCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "follows", label: "Follows" },
  { id: "likes", label: "Likes" },
  { id: "comments", label: "Comments" },
  { id: "requests", label: "Follow requests" },
];

const EMPTY: Record<NotificationCategory, { icon: typeof Bell; title: string; hint: string }> = {
  all: { icon: Bell, title: "No notifications yet", hint: "When someone follows you, likes or comments on your posts, or asks to follow you, it shows up here." },
  follows: { icon: UserPlus, title: "No new followers yet", hint: "You'll see who starts following you and who accepts your follow requests." },
  likes: { icon: Heart, title: "No likes yet", hint: "When someone likes one of your posts, you'll see it here." },
  comments: { icon: MessageCircle, title: "No comments yet", hint: "Comments on your posts and replies to your comments appear here." },
  requests: { icon: UserPlus, title: "No follow requests", hint: "If your account is private, people who ask to follow you appear here to accept or reject." },
};

type Status = "loading" | "ready" | "error";
const PAGE = 20;

export default function NotificationsPage() {
  const { version, markAllRead } = useNotifications();
  const [filter, setFilter] = useState<NotificationCategory>("all");
  const [items, setItems] = useState<NotificationView[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const loaded = useRef(PAGE);

  const load = useCallback(
    async (category: NotificationCategory, opts: { silent?: boolean } = {}) => {
      if (!opts.silent) setStatus("loading");
      try {
        const limit = Math.min(50, Math.max(PAGE, loaded.current));
        const res = await fetch(`/api/notifications?category=${category}&limit=${limit}`, { cache: "no-store", headers: { Accept: "application/json" } });
        if (res.status === 401) return window.location.replace("/auth/login");
        const json = await res.json();
        if (!json?.ok) throw new Error();
        setItems(json.data.items);
        setCursor(json.data.nextCursor);
        setStatus("ready");
        if (json.data.unread > 0) void markAllRead();
      } catch {
        if (!opts.silent) setStatus("error");
      }
    },
    [markAllRead]
  );

  // Switching category: fresh load.
  useEffect(() => {
    loaded.current = PAGE;
    void load(filter);
  }, [filter, load]);

  // Live: something changed on the server (new, removed or read elsewhere).
  const firstVersion = useRef(version);
  useEffect(() => {
    if (version === firstVersion.current) return;
    void load(filter, { silent: true });
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const res = await fetch(`/api/notifications?category=${filter}&limit=${PAGE}&cursor=${cursor}`, { cache: "no-store" });
      const json = await res.json();
      if (!json?.ok) throw new Error();
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const next = [...prev, ...(json.data.items as NotificationView[]).filter((i) => !seen.has(i.id))];
        loaded.current = next.length;
        return next;
      });
      setCursor(json.data.nextCursor);
    } catch {
      setMoreError("Couldn't load older notifications. Try again.");
    } finally {
      setLoadingMore(false);
    }
  };

  const update = (next: NotificationView) => setItems((prev) => prev.map((p) => (p.id === next.id ? next : p)));
  const groups = groupByDay(items);
  const empty = EMPTY[filter];

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Notifications</h1>
      <div className="scrollbar-none mt-5 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            aria-pressed={filter === f.id}
            className={cn(
              "shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition",
              filter === f.id ? "bg-brand text-white" : "bg-white/[0.05] text-white/60 ring-1 ring-white/10 hover:text-white"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <motion.div key={filter} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-6" aria-live="polite" aria-busy={status === "loading"}>
        {status === "loading" && (
          <div className="divide-y divide-white/[0.05] overflow-hidden rounded-2xl bg-ink-850/70 ring-1 ring-white/[0.06]">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center gap-3 p-3 sm:p-4">
                <span className="h-[46px] w-[46px] shrink-0 animate-pulse rounded-full bg-white/[0.06]" />
                <div className="flex-1 space-y-2">
                  <span className="block h-3 w-2/3 animate-pulse rounded bg-white/[0.06]" />
                  <span className="block h-2.5 w-1/4 animate-pulse rounded bg-white/[0.04]" />
                </div>
              </div>
            ))}
            <span className="sr-only">Loading notifications</span>
          </div>
        )}

        {status === "error" && (
          <div role="alert" className="rounded-2xl bg-ink-850/70 p-6 text-center ring-1 ring-white/[0.06]">
            <p className="text-sm text-white/70">Couldn&apos;t load your notifications. Check your connection and try again.</p>
            <button type="button" onClick={() => load(filter)} className="mt-3 rounded-full bg-brand px-4 py-1.5 text-sm font-semibold text-white">
              Try again
            </button>
          </div>
        )}

        {status === "ready" &&
          groups.map((group) => (
            <section key={group.key} aria-label={`${group.label}, ${group.date}`}>
              <p className="mb-2 flex flex-wrap items-baseline gap-x-2">
                <span className="text-xs font-bold uppercase tracking-wider text-white/40">{group.label}</span>
                <time dateTime={group.key} className="text-xs text-white/30">{group.date}</time>
              </p>
              <div className="divide-y divide-white/[0.05] overflow-hidden rounded-2xl bg-ink-850/70 ring-1 ring-white/[0.06]">
                {group.items.map((n) => (
                  <NotificationItem key={n.id} notification={n} onChange={update} />
                ))}
              </div>
            </section>
          ))}

        {status === "ready" && items.length === 0 && (
          <div className="flex flex-col items-center py-14 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-white/[0.05] ring-1 ring-white/10">
              <empty.icon className="h-6 w-6 text-white/50" />
            </span>
            <p className="mt-4 font-display text-base font-semibold text-white">{empty.title}</p>
            <p className="mt-1 max-w-sm text-sm text-white/50">{empty.hint}</p>
          </div>
        )}

        {status === "ready" && cursor && (
          <div className="text-center">
            <button type="button" onClick={loadMore} disabled={loadingMore}
              className="rounded-full bg-white/[0.05] px-4 py-1.5 text-sm font-semibold text-white/70 ring-1 ring-white/10 hover:text-white disabled:opacity-50">
              {loadingMore ? "Loading…" : "Show older notifications"}
            </button>
            {moreError && <p role="alert" className="mt-2 text-xs text-pink-300">{moreError}</p>}
          </div>
        )}
      </motion.div>
    </div>
  );
}
