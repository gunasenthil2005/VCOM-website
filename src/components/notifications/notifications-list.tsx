"use client";

import { useState } from "react";
import { Bell, Heart, MessageCircle, ShieldAlert, UserPlus, KeyRound } from "lucide-react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";

type N = { id: string; type: string; text: string; read: boolean; createdAt: string };
const ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  like: Heart, comment: MessageCircle, reply: MessageCircle, follow: UserPlus, suspicious_activity: ShieldAlert,
  new_login: KeyRound, password_changed: KeyRound,
};
const FILTERS = [["all", "All"], ["unread", "Unread"], ["security", "Security"]] as const;

export function NotificationsList({ initial, initialCursor }: { initial: N[]; initialCursor: string | null }) {
  const [items, setItems] = useState(initial);
  const [cursor, setCursor] = useState(initialCursor);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [loading, setLoading] = useState(false);

  async function load(f: typeof filter, after?: string) {
    setLoading(true);
    const r = await api<{ items: N[]; nextCursor: string | null }>(`/api/notifications?filter=${f}${after ? `&cursor=${after}` : ""}`);
    setLoading(false);
    if (r.ok) { setItems((p) => (after ? [...p, ...r.data.items] : r.data.items)); setCursor(r.data.nextCursor); }
  }
  async function markAll() {
    const r = await api("/api/notifications", { body: { all: true } });
    if (r.ok) setItems((p) => p.map((n) => ({ ...n, read: true })));
  }
  async function markOne(id: string) {
    setItems((p) => p.map((n) => (n.id === id ? { ...n, read: true } : n)));
    await api("/api/notifications", { body: { ids: [id] } });
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-extrabold">Notifications</h1>
        <Button variant="secondary" size="sm" onClick={markAll} disabled={!items.some((n) => !n.read)}>Mark all as read</Button>
      </div>
      <div role="tablist" aria-label="Filter notifications" className="mt-6 flex gap-2">
        {FILTERS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={filter === id} onClick={() => { setFilter(id); void load(id); }}
            className="rounded-[var(--radius-chip)] px-4 py-1.5 text-sm font-bold ring-1 ring-[var(--line)] aria-selected:bg-signal aria-selected:text-white aria-selected:ring-signal">
            {label}
          </button>
        ))}
      </div>
      {loading && items.length === 0 ? <div className="skeleton mt-6 h-24" /> : items.length === 0 ? (
        <div className="py-20 text-center"><Bell className="mx-auto size-10 text-[var(--fg-muted)]" aria-hidden /><p className="mt-3 font-display text-2xl font-bold">You're all caught up</p></div>
      ) : (
        <ul className="mt-4 divide-y divide-[var(--line)]">
          {items.map((n) => {
            const Icon = ICON[n.type] ?? Bell;
            const security = ["suspicious_activity", "password_changed", "new_login"].includes(n.type);
            return (
              <li key={n.id}>
                <button onClick={() => !n.read && markOne(n.id)} className="flex w-full items-start gap-4 py-4 text-left">
                  <Icon className={`mt-0.5 size-6 shrink-0 ${security ? "text-warn" : "text-signal"}`} aria-hidden />
                  <span className="flex-1">
                    <span className={n.read ? "text-[var(--fg-muted)]" : "font-bold"}>{n.text}</span>
                    <span className="block text-sm text-[var(--fg-muted)]"><time dateTime={n.createdAt}>{new Date(n.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time></span>
                  </span>
                  {!n.read && <span className="mt-2 size-2.5 rounded-full bg-bloom" aria-label="Unread" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {cursor && <div className="py-6 text-center"><Button variant="secondary" loading={loading} onClick={() => load(filter, cursor)}>Load older</Button></div>}
    </div>
  );
}
