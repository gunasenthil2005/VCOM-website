"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";

type SessionInfo = { authenticated: boolean; expiresAt?: string; warnBeforeMs?: number };

/**
 * Warns before the server-enforced inactivity timeout. "Stay signed in" calls
 * the session endpoint, which slides the idle window (never past the 24 h /
 * 7 day absolute limit). Uses a native <dialog> for focus trapping.
 */
export function SessionWatcher() {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [warnMs, setWarnMs] = useState(120_000);
  const [left, setLeft] = useState(0);

  async function refresh() {
    const r = await api<SessionInfo>("/api/auth/session");
    if (r.ok && r.data.authenticated && r.data.expiresAt) {
      setExpiresAt(new Date(r.data.expiresAt).getTime());
      setWarnMs(r.data.warnBeforeMs ?? 120_000);
      dialog.current?.close();
    } else {
      router.replace("/auth/login?expired=1");
    }
  }

  useEffect(() => { void refresh(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!expiresAt) return;
    const t = setInterval(() => {
      const ms = expiresAt - Date.now();
      setLeft(ms);
      if (ms <= 0) {
        clearInterval(t);
        router.replace("/auth/login?expired=1");
      } else if (ms <= warnMs && dialog.current && !dialog.current.open) {
        dialog.current.showModal();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [expiresAt, warnMs, router]);

  const secs = Math.max(0, Math.ceil(left / 1000));
  return (
    <dialog ref={dialog} aria-labelledby="sess-title" className="m-auto w-[min(92vw,26rem)] rounded-[var(--radius-panel)] bg-[var(--bg-raised)] p-6 text-[var(--fg)] backdrop:bg-black/50">
      <h2 id="sess-title" className="text-2xl font-bold">Still there?</h2>
      <p className="mt-2 text-[var(--fg-muted)]" aria-live="polite">You'll be signed out in {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")} to keep your account safe.</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={async () => { await api("/api/auth/logout", { body: {} }); router.replace("/auth/login"); }}>Sign out</Button>
        <Button onClick={refresh} autoFocus>Stay signed in</Button>
      </div>
    </dialog>
  );
}
