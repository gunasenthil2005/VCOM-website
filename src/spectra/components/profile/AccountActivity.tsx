"use client";

import { CalendarClock, KeyRound, Laptop, LogIn, LogOut, ShieldAlert, Smartphone, Tablet, UserPen, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { api } from "@/lib/client/api";
import { cn } from "@/spectra/lib/utils";
import { EVENT_LABELS, formatDateTime, type MyProfile } from "./useMyProfile";

const EVENT_ICON: Record<string, LucideIcon> = {
  account_activated: CalendarClock, password_set: KeyRound, password_changed: KeyRound, password_reset: KeyRound,
  login_success: LogIn, logout: LogOut, logout_all: LogOut, session_revoked: LogOut, suspicious_login: ShieldAlert,
};

/** Four headline facts, all from the database. */
export function AccountOverview({ p }: { p: MyProfile }) {
  const items = [
    { label: "Account created", value: formatDateTime(p.account.createdAt), icon: CalendarClock },
    { label: "Last login", value: formatDateTime(p.account.lastLoginAt), icon: LogIn },
    { label: "Password last changed", value: formatDateTime(p.account.passwordChangedAt), icon: KeyRound },
    { label: "Logged-in devices", value: String(p.sessions.length), icon: Laptop },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ label, value, icon: Icon }) => (
        <div key={label} className="flex items-center gap-3 rounded-2xl bg-ink-850/70 p-4 ring-1 ring-white/[0.06]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent-soft"><Icon className="h-5 w-5" /></span>
          <div className="min-w-0">
            <p className="text-xs text-white/45">{label}</p>
            <p className="truncate font-semibold text-white">{value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Account history: creation, password set/changes, sign-ins, sign-outs, profile edits. Never contains passwords. */
export function ActivityTimeline({ p, filter }: { p: MyProfile; filter?: (event: string) => boolean }) {
  const list = filter ? p.activity.filter((a) => filter(a.event)) : p.activity;
  if (!list.length) return <p className="rounded-2xl bg-ink-850/70 p-6 text-center text-sm text-white/50 ring-1 ring-white/[0.06]">No activity recorded yet.</p>;
  return (
    <ol className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl bg-ink-850/70 ring-1 ring-white/[0.06]">
      {list.map((a) => {
        const Icon = EVENT_ICON[a.event] ?? UserPen;
        const warn = a.event === "suspicious_login";
        return (
          <li key={a.id} className="flex items-start gap-3 px-4 py-3">
            <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", warn ? "text-amber-400" : "text-accent-soft")} />
            <div className="min-w-0 flex-1">
              <p className={cn("text-sm font-semibold", warn ? "text-amber-300" : "text-white")}>{EVENT_LABELS[a.event] ?? a.event}</p>
              <p className="truncate text-xs text-white/45">{[a.device, a.ipPrefix && `network ${a.ipPrefix}`].filter(Boolean).join(" · ") || "—"}</p>
            </div>
            <time className="shrink-0 text-xs text-white/50" dateTime={String(a.at)}>{formatDateTime(a.at)}</time>
          </li>
        );
      })}
    </ol>
  );
}

/** Active sessions with per-device sign-out; the current device is marked and not revocable here. */
export function DeviceSessions({ p, onChanged }: { p: MyProfile; onChanged: () => void }) {
  const [busy, setBusy] = useState<string | null>(null);
  async function revoke(id: string) {
    setBusy(id);
    await api(`/api/account/sessions/${id}`, { method: "DELETE" });
    setBusy(null);
    onChanged();
  }
  return (
    <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl bg-ink-850/70 ring-1 ring-white/[0.06]">
      {p.sessions.map((s) => {
        const Icon = s.type === "mobile" ? Smartphone : s.type === "tablet" ? Tablet : Laptop;
        return (
          <li key={s.id} className="flex items-center gap-3 px-4 py-3">
            <Icon className="h-5 w-5 shrink-0 text-white/60" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white">
                {s.browser} on {s.os}
                {s.current && <span className="ml-2 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">This device</span>}
              </p>
              <p className="truncate text-xs text-white/45">
                Signed in {formatDateTime(s.signedInAt)} · last active {formatDateTime(s.lastSeenAt)}{s.ipPrefix ? ` · network ${s.ipPrefix}` : ""}
              </p>
            </div>
            {!s.current && (
              <button type="button" onClick={() => revoke(s.id)} disabled={busy === s.id}
                className="inline-flex h-8 items-center rounded-full bg-white/[0.06] px-3 text-xs font-semibold text-white/80 ring-1 ring-white/10 hover:text-white disabled:opacity-50">
                {busy === s.id ? "Signing out…" : "Sign out"}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
