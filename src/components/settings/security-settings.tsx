"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Laptop, Smartphone, Tablet } from "lucide-react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { StrengthMeter } from "@/components/auth/strength-meter";
import { Turnstile } from "@/components/auth/turnstile";
import { CAPTCHA_ENABLED } from "@/lib/security/captcha-flag";

type Sess = { id: string; current: boolean; device: { browser: string; os: string; type: string } | null; ipPrefix: string | null; lastSeenAt: string; createdAt: string };
type Activity = { event: string; ipPrefix: string | null; at: string };

const EVENT_LABEL: Record<string, string> = {
  login_success: "Signed in", login_failed: "Failed sign-in attempt", logout: "Signed out", logout_all: "Signed out everywhere",
  password_changed: "Password changed", password_reset: "Password reset", suspicious_login: "Sign-in from a new network",
  session_revoked: "Device signed out", otp_failed: "Incorrect verification code", otp_locked: "Code entry locked",
  account_activated: "Account created", login_password_ok: "Password accepted, code sent", account_restored: "Account restored",
};
const fmt = (d: string) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export function SecuritySettings() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Sess[] | null>(null);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [pw, setPw] = useState({ currentPassword: "", password: "", confirmPassword: "" });
  const [pwErr, setPwErr] = useState<Record<string, string>>({});
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [del, setDel] = useState({ password: "", confirmText: "" });
  const [delErr, setDelErr] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState<string | null>(null);

  async function load() {
    const r = await api<{ sessions: Sess[]; activity: Activity[] }>("/api/account/sessions");
    if (r.ok) { setSessions(r.data.sessions); setActivity(r.data.activity); }
  }
  useEffect(() => { void load(); }, []);

  async function revoke(id: string) {
    setBusy(id);
    const r = await api(`/api/account/sessions/${id}`, { method: "DELETE" });
    setBusy(null);
    if (r.ok) setSessions((s) => s?.filter((x) => x.id !== id) ?? null);
  }
  async function logoutAll() {
    setBusy("all");
    await api("/api/auth/logout", { body: { all: true } });
    router.replace("/auth/login");
  }
  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwErr({}); setPwMsg(null); setBusy("pw");
    const r = await api<{ otherSessionsRevoked: number }>("/api/account/password", { body: pw });
    setBusy(null);
    if (!r.ok) return setPwErr(r.error.fields ?? { _: r.error.message });
    setPw({ currentPassword: "", password: "", confirmPassword: "" });
    setPwMsg(`Password changed. ${r.data.otherSessionsRevoked} other device${r.data.otherSessionsRevoked === 1 ? " was" : "s were"} signed out.`);
    void load();
  }
  async function startDelete(e: React.FormEvent) {
    e.preventDefault();
    setDelErr(null); setBusy("del");
    const r = await api<{ next: string }>("/api/account/delete", { body: { ...del, captchaToken: captcha ?? "" } });
    setBusy(null);
    if (!r.ok) return setDelErr(r.error.fields?.password ?? r.error.fields?.confirmText ?? r.error.message);
    router.push(r.data.next);
  }

  const DevIcon = (t?: string) => (t === "mobile" ? Smartphone : t === "tablet" ? Tablet : Laptop);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-14">
      <h1 className="text-4xl font-extrabold">Security</h1>

      <section aria-labelledby="s-sessions">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="s-sessions" className="text-2xl font-bold">Where you're signed in</h2>
          <Button variant="secondary" size="sm" onClick={logoutAll} loading={busy === "all"}>Sign out of all devices</Button>
        </div>
        {!sessions ? <div className="skeleton mt-4 h-28" /> : (
          <ul className="mt-4 divide-y divide-[var(--line)]">
            {sessions.map((s) => {
              const I = DevIcon(s.device?.type);
              return (
                <li key={s.id} className="flex items-center gap-4 py-4">
                  <I className="size-7 shrink-0 text-[var(--fg-muted)]" aria-hidden />
                  <div className="flex-1">
                    <p className="font-bold">{s.device ? `${s.device.browser} on ${s.device.os}` : "Unknown device"}{s.current && <span className="ml-2 text-sm text-mint">This device</span>}</p>
                    <p className="text-sm text-[var(--fg-muted)]">Last active {fmt(s.lastSeenAt)}{s.ipPrefix && ` · network ${s.ipPrefix}`}</p>
                  </div>
                  {!s.current && <Button size="sm" variant="ghost" loading={busy === s.id} onClick={() => revoke(s.id)}>Sign out</Button>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="s-password">
        <h2 id="s-password" className="text-2xl font-bold">Change password</h2>
        <form onSubmit={changePassword} className="mt-4 flex flex-col gap-4">
          <PasswordField label="Current password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} error={pwErr.currentPassword} />
          <div>
            <PasswordField label="New password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} error={pwErr.password} hint="You can't reuse any of your last 5 VCOM passwords." />
            <StrengthMeter password={pw.password} />
          </div>
          <PasswordField label="Confirm new password" autoComplete="new-password" value={pw.confirmPassword} onChange={(e) => setPw({ ...pw, confirmPassword: e.target.value })} error={pwErr.confirmPassword} />
          {pwErr._ && <p role="alert" className="font-bold text-danger">{pwErr._}</p>}
          {pwMsg && <p role="status" className="text-mint">{pwMsg}</p>}
          <Button type="submit" loading={busy === "pw"} className="self-start">Change password</Button>
        </form>
      </section>

      <section aria-labelledby="s-activity">
        <h2 id="s-activity" className="text-2xl font-bold">Recent security activity</h2>
        {activity.length === 0 ? <p className="mt-3 text-[var(--fg-muted)]">No activity recorded yet.</p> : (
          <ol className="mt-4 flex flex-col gap-3">
            {activity.map((a, i) => (
              <li key={i} className="flex justify-between gap-4 text-sm">
                <span className={a.event.includes("fail") || a.event.includes("suspicious") || a.event.includes("locked") ? "font-bold text-warn" : ""}>{EVENT_LABEL[a.event] ?? a.event}</span>
                <span className="text-[var(--fg-muted)]">{fmt(a.at)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="s-delete" className="rounded-[var(--radius-panel)] p-6 ring-1 ring-danger/50">
        <h2 id="s-delete" className="text-2xl font-bold text-danger">Delete account</h2>
        <div className="mt-3 flex flex-col gap-2 text-[var(--fg-muted)]">
          <p>Deleting signs you out everywhere and hides your profile straight away. After 14 days your account, posts, comments, messages, follows and uploaded media are permanently deleted.</p>
          <p>Sign in before then to cancel. Security logs (shortened network address, browser type) are kept for up to 90 days to protect against abuse, then deleted automatically.</p>
        </div>
        <form onSubmit={startDelete} className="mt-5 flex flex-col gap-4">
          <PasswordField label="Your password" autoComplete="current-password" value={del.password} onChange={(e) => setDel({ ...del, password: e.target.value })} />
          <Field label="Type DELETE to confirm" autoComplete="off" value={del.confirmText} onChange={(e) => setDel({ ...del, confirmText: e.target.value })} />
          <Turnstile action="delete" onToken={setCaptcha} />
          {delErr && <p role="alert" className="font-bold text-danger">{delErr}</p>}
          <Button type="submit" variant="danger" loading={busy === "del"} disabled={del.confirmText !== "DELETE" || !del.password || (CAPTCHA_ENABLED && !captcha)} className="self-start">
            Send confirmation code
          </Button>
        </form>
      </section>
    </div>
  );
}
