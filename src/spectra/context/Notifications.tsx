"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

/**
 * Live notification state for the signed-in user.
 * Listens to /api/notifications/stream (Server-Sent Events). Each event carries the
 * unread count and bumps `version`, so open lists refetch. If the stream can't
 * connect, it falls back to polling, and it always rechecks when the tab regains focus.
 */
interface NotificationsState {
  unread: number;
  /** Increases whenever your notifications change on the server. */
  version: number;
  setUnread: (n: number) => void;
  markAllRead: () => Promise<void>;
}

const Ctx = createContext<NotificationsState | null>(null);
const FALLBACK_POLL_MS = 15_000;

export function NotificationsProvider({ initialUnread, children }: { initialUnread: number; children: React.ReactNode }) {
  const [unread, setUnread] = useState(initialUnread);
  const [version, setVersion] = useState(0);
  const lastUnread = useRef(initialUnread);

  const apply = useCallback((n: number, bump = true) => {
    lastUnread.current = n;
    setUnread(n);
    if (bump) setVersion((v) => v + 1);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?limit=1", { cache: "no-store", headers: { Accept: "application/json" } });
      if (res.status === 401) {
        window.location.replace("/auth/login");
        return;
      }
      const json = await res.json();
      if (json?.ok) apply(json.data.unread);
    } catch {
      /* offline: the next poll or focus tries again */
    }
  }, [apply]);

  useEffect(() => {
    let es: EventSource | null = null;
    let poll: ReturnType<typeof setInterval> | undefined;
    let failures = 0;

    const startPolling = () => {
      if (!poll) poll = setInterval(refresh, FALLBACK_POLL_MS);
    };

    if (typeof EventSource !== "undefined") {
      es = new EventSource("/api/notifications/stream");
      es.addEventListener("notifications", (e) => {
        failures = 0;
        try {
          apply((JSON.parse((e as MessageEvent).data) as { unread: number }).unread);
        } catch {
          /* ignore a malformed event */
        }
      });
      es.onerror = () => {
        // The stream closes every ~25s by design and the browser reconnects. Repeated
        // failures (e.g. signed out, or a proxy that blocks streaming) switch to polling.
        failures += 1;
        if (failures >= 3 || es?.readyState === EventSource.CLOSED) {
          es?.close();
          startPolling();
          void refresh();
        }
      };
    } else {
      startPolling();
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      es?.close();
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [apply, refresh]);

  const markAllRead = useCallback(async () => {
    if (lastUnread.current === 0) return;
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", "X-VCOM-Request": "1" },
        body: JSON.stringify({ all: true }),
      });
      const json = await res.json();
      if (json?.ok) apply(json.data.unread, false);
    } catch {
      /* keep the badge; it's retried next time */
    }
  }, [apply]);

  const value = useMemo(() => ({ unread, version, setUnread: (n: number) => apply(n, false), markAllRead }), [unread, version, apply, markAllRead]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useNotifications() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useNotifications must be used inside NotificationsProvider");
  return ctx;
}
