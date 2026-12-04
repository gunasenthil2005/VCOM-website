"use client";

import {
  Bell, ChevronRight, History, KeyRound, Laptop, Loader2, Lock, LogOut, Settings2, ShieldCheck, UserCircle2, UserPen, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { logout } from "@/spectra/context/CurrentUser";
import { STORAGE_KEYS } from "@/spectra/lib/storage";
import { cn } from "@/spectra/lib/utils";
import { AvatarUploader } from "@/spectra/components/profile/AvatarUploader";
import { EditProfileForm } from "@/spectra/components/profile/EditProfileForm";
import { ActivityTimeline, DeviceSessions } from "@/spectra/components/profile/AccountActivity";
import { formatDateTime, useMyProfile, type MyProfile } from "@/spectra/components/profile/useMyProfile";

type Section = "info" | "edit" | "preferences" | "privacy" | "security" | "login" | "devices" | "notifications";

const SECTIONS: Array<{ id: Section; label: string; icon: LucideIcon }> = [
  { id: "info", label: "Account information", icon: UserCircle2 },
  { id: "edit", label: "Edit profile", icon: UserPen },
  { id: "preferences", label: "Account preferences", icon: Settings2 },
  { id: "privacy", label: "Privacy", icon: Lock },
  { id: "security", label: "Security and password", icon: ShieldCheck },
  { id: "login", label: "Login activity", icon: History },
  { id: "devices", label: "Devices and sessions", icon: Laptop },
  { id: "notifications", label: "Notifications", icon: Bell },
];

const LOGIN_EVENTS = new Set(["login_success", "logout", "logout_all", "session_revoked", "suspicious_login"]);

export default function AccountSettingsPage() {
  const { data: p, error, reload, apply } = useMyProfile();
  const [section, setSection] = useState<Section>("info");

  useEffect(() => {
    const h = window.location.hash.slice(1) as Section;
    if (SECTIONS.some((s) => s.id === h)) setSection(h);
  }, []);
  const go = (s: Section) => {
    setSection(s);
    history.replaceState(null, "", `#${s}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-white/50">Your account, privacy and security.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="h-max rounded-[24px] bg-ink-850/70 p-2 ring-1 ring-white/[0.06]">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => go(id)} aria-current={section === id ? "page" : undefined}
              className={cn("flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold transition",
                section === id ? "bg-white/[0.08] text-white" : "text-white/60 hover:bg-white/[0.04] hover:text-white")}>
              <Icon className="h-4 w-4" /> <span className="flex-1">{label}</span> <ChevronRight className="h-4 w-4 opacity-40" />
            </button>
          ))}
          <div className="my-2 h-px bg-white/[0.06]" />
          <button type="button" onClick={() => logout()} className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-hot-pink hover:bg-hot-pink/10">
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </nav>

        <section className="border-gradient relative min-w-0 rounded-[28px] bg-ink-850/80 p-5 sm:p-7">
          {error && <p role="alert" className="mb-4 rounded-2xl bg-hot-pink/10 px-4 py-3 text-sm font-semibold text-hot-pink">{error}</p>}
          {!p ? <div className="skeleton h-48 rounded-2xl" /> : (
            <>
              {section === "info" && <AccountInfo p={p} />}
              {section === "edit" && (
                <Panel title="Edit profile" note="Change your picture, name, username and bio.">
                  <div className="mb-6"><AvatarUploader size={88} onChanged={reload} /></div>
                  <EditProfileForm profile={p} onSaved={apply} />
                </Panel>
              )}
              {section === "preferences" && <Preferences p={p} onSaved={apply} />}
              {section === "privacy" && <Privacy p={p} onSaved={apply} />}
              {section === "security" && <Security p={p} onChanged={reload} />}
              {section === "login" && (
                <Panel title="Login activity" note="Every sign-in and sign-out on your account, newest first. Kept for 90 days.">
                  <ActivityTimeline p={p} filter={(e) => LOGIN_EVENTS.has(e)} />
                </Panel>
              )}
              {section === "devices" && (
                <Panel title="Devices and sessions" note={`You're signed in on ${p.sessions.length} device${p.sessions.length === 1 ? "" : "s"}.`}>
                  <DeviceSessions p={p} onChanged={reload} />
                  <button type="button" onClick={() => logout(true)} className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white/80 ring-1 ring-white/10 hover:text-white">
                    <LogOut className="h-4 w-4" /> Sign out of all devices
                  </button>
                </Panel>
              )}
              {section === "notifications" && <Notifications p={p} onSaved={apply} />}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Panel({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-display text-xl font-bold text-white">{title}</h2>
      {note && <p className="mt-1 text-sm text-white/50">{note}</p>}
      <div className="mt-5">{children}</div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3">
      <span className="text-sm text-white/50">{label}</span>
      <span className={cn("text-sm font-semibold text-white", mono && "font-mono text-xs")}>{value}</span>
    </div>
  );
}

function AccountInfo({ p }: { p: MyProfile }) {
  const verified = (ok: boolean) => <span className={cn("ml-2 text-xs", ok ? "text-emerald-300" : "text-white/40")}>{ok ? "Verified" : "Not verified"}</span>;
  return (
    <Panel title="Account information" note="Details stored on your VCOM account.">
      <div className="divide-y divide-white/[0.06]">
        <Row label="Name" value={p.fullName} />
        <Row label="Username" value={`@${p.username}`} />
        <Row label="User ID" value={p.id} mono />
        <Row label="Email" value={p.account.email ? <>{p.account.email}{verified(p.account.emailVerified)}</> : "Not added"} />
        <Row label="Phone" value={p.account.phone ? <>{p.account.phone}{verified(p.account.phoneVerified)}</> : "Not added"} />
        <Row label="Account created" value={formatDateTime(p.account.createdAt)} />
        <Row label="Last login" value={formatDateTime(p.account.lastLoginAt)} />
        <Row label="Followers · Following · Posts" value={`${p.stats.followers} · ${p.stats.following} · ${p.stats.posts}`} />
      </div>
    </Panel>
  );
}

function Toggle({ label, hint, checked, onChange, disabled }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-semibold text-white">{label}</span>
        {hint && <span className="block text-xs text-white/45">{hint}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50", checked ? "bg-brand" : "bg-white/15")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all", checked ? "left-[22px]" : "left-0.5")} />
      </button>
    </label>
  );
}

function useSaver(onSaved: (p: MyProfile) => void) {
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  async function save(body: unknown) {
    setSaving(true);
    setMsg(null);
    const r = await api<MyProfile>("/api/me/preferences", { method: "PATCH", body });
    setSaving(false);
    if (r.ok) { onSaved(r.data); setMsg("Saved"); setTimeout(() => setMsg(null), 1500); }
    else setMsg(r.error.message);
  }
  return { saving, msg, save };
}

function Preferences({ p, onSaved }: { p: MyProfile; onSaved: (p: MyProfile) => void }) {
  const { saving, msg, save } = useSaver(onSaved);
  const resetDevice = () => {
    Object.values(STORAGE_KEYS).forEach((k) => window.localStorage.removeItem(k));
    window.location.href = "/interests";
  };
  return (
    <Panel title="Account preferences" note={msg ?? undefined}>
      <div className="divide-y divide-white/[0.06]">
        <Toggle label="Personalised recommendations" hint="Use your interests, follows and likes to shape your feed." checked={p.preferences.personalizedRecommendations} disabled={saving}
          onChange={(v) => save({ preferences: { personalizedRecommendations: v } })} />
        <Toggle label="Save search history" hint="Keep your recent searches for quicker access." checked={p.preferences.saveSearchHistory} disabled={saving}
          onChange={(v) => save({ preferences: { saveSearchHistory: v } })} />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/interests" className="inline-flex h-10 items-center rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white/80 ring-1 ring-white/10 hover:text-white">Edit interests</Link>
        <button type="button" onClick={resetDevice} className="inline-flex h-10 items-center rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white/70 ring-1 ring-white/10 hover:text-white">
          Reset interests and likes on this device
        </button>
      </div>
    </Panel>
  );
}

function Privacy({ p, onSaved }: { p: MyProfile; onSaved: (p: MyProfile) => void }) {
  const { saving, msg, save } = useSaver(onSaved);
  return (
    <Panel title="Privacy" note={msg ?? undefined}>
      <div className="divide-y divide-white/[0.06]">
        <Toggle label="Private account" hint="Only approved followers can see your posts." checked={p.privacy.isPrivate} disabled={saving}
          onChange={(v) => save({ privacy: { isPrivate: v } })} />
        <Toggle label="Show my interests on my profile" checked={p.privacy.showInterests} disabled={saving}
          onChange={(v) => save({ privacy: { showInterests: v } })} />
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <span className="text-sm font-semibold text-white">Who can message me</span>
          <select value={p.preferences.messagePermission} disabled={saving}
            onChange={(e) => save({ preferences: { messagePermission: e.target.value } })}
            className="h-10 rounded-full bg-white/[0.06] px-4 text-sm text-white ring-1 ring-white/10 focus:outline-none focus:ring-accent">
            <option value="everyone">Everyone</option>
            <option value="following">People I follow</option>
            <option value="nobody">Nobody</option>
          </select>
        </div>
      </div>
    </Panel>
  );
}

function Notifications({ p, onSaved }: { p: MyProfile; onSaved: (p: MyProfile) => void }) {
  const { saving, msg, save } = useSaver(onSaved);
  const items: Array<[keyof MyProfile["preferences"]["notify"], string]> = [
    ["follows", "New followers"], ["likes", "Likes on my posts"], ["comments", "Comments and replies"],
    ["messages", "Messages"], ["community", "Community activity"],
  ];
  return (
    <Panel title="Notifications" note={msg ?? "Security alerts (new sign-ins, password changes) are always sent."}>
      <div className="divide-y divide-white/[0.06]">
        {items.map(([k, label]) => (
          <Toggle key={k} label={label} checked={p.preferences.notify[k]} disabled={saving} onChange={(v) => save({ preferences: { notify: { [k]: v } } })} />
        ))}
      </div>
    </Panel>
  );
}

function Security({ p, onChanged }: { p: MyProfile; onChanged: () => void }) {
  const [f, setF] = useState({ currentPassword: "", password: "", confirmPassword: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const input = "h-11 w-full rounded-2xl bg-white/[0.05] px-4 text-sm text-white ring-1 ring-white/10 focus:outline-none focus:ring-2 focus:ring-accent";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({}); setMsg(null);
    if (f.password !== f.confirmPassword) return setErrors({ confirmPassword: "Passwords don't match." });
    setBusy(true);
    const r = await api<{ otherSessionsRevoked: number }>("/api/account/password", { body: f });
    setBusy(false);
    if (!r.ok) { setErrors(r.error.fields ?? {}); return setMsg(r.error.message); }
    setF({ currentPassword: "", password: "", confirmPassword: "" });
    setMsg(`Password changed. ${r.data.otherSessionsRevoked} other device${r.data.otherSessionsRevoked === 1 ? " was" : "s were"} signed out.`);
    onChanged();
  }

  const field = (k: keyof typeof f, label: string, auto: string) => (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold text-white/60">{label}</span>
      <input type="password" autoComplete={auto} className={input} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!errors[k] || undefined} />
      {errors[k] && <span role="alert" className="text-xs font-semibold text-hot-pink">{errors[k]}</span>}
    </label>
  );

  return (
    <Panel title="Security and password" note={`Password last changed ${formatDateTime(p.account.passwordChangedAt)}.`}>
      <form onSubmit={submit} noValidate className="max-w-md space-y-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white"><KeyRound className="h-4 w-4" /> Change password</h3>
        {field("currentPassword", "Current password", "current-password")}
        {field("password", "New password (at least 12 characters, not one of your last 5)", "new-password")}
        {field("confirmPassword", "Confirm new password", "new-password")}
        {msg && <p role="status" className="text-sm text-white/80">{msg}</p>}
        <button type="submit" disabled={busy} className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white disabled:opacity-50">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Change password
        </button>
      </form>
      <div className="mt-8 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
        <p className="text-sm font-semibold text-white">Delete account</p>
        <p className="mt-1 text-xs text-white/50">Requires your password and a confirmation code. You have 14 days to change your mind.</p>
        <a href="/settings/security" className="mt-3 inline-flex h-9 items-center rounded-full bg-hot-pink/15 px-4 text-xs font-semibold text-hot-pink hover:bg-hot-pink/25">Go to account deletion</a>
      </div>
    </Panel>
  );
}
