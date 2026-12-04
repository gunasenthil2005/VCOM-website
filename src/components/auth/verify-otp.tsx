"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Mail, Smartphone } from "lucide-react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { OtpInput } from "./otp-input";
import { Turnstile } from "./turnstile";
import { CAPTCHA_ENABLED } from "@/lib/security/captcha-flag";

type Option = { channel: "email" | "phone"; masked: string };
type State = {
  purpose: string; channel: "email" | "phone" | null; options: Option[];
  codeExpiresAt: string | null; resendAvailableAt: string | null; attemptsLeft: number;
};

const HEADINGS: Record<string, string> = {
  register: "Confirm it's you",
  login: "Enter your sign-in code",
  reset: "Check for your reset code",
  delete: "Confirm account deletion",
};

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}
const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function VerifyOtp() {
  const router = useRouter();
  const now = useNow();
  const [state, setState] = useState<State | null>(null);
  const [expired, setExpired] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needCaptcha, setNeedCaptcha] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [sends, setSends] = useState(0);

  const load = useCallback(async () => {
    const r = await api<State>("/api/auth/otp/state");
    if (r.ok) setState(r.data);
    else setExpired(true);
  }, []);
  useEffect(() => { void load(); }, [load]);

  // Login with a single channel is sent automatically; poll once shortly after for the expiry time.
  useEffect(() => {
    if (state && state.channel && !state.codeExpiresAt) {
      const t = setTimeout(load, 1500);
      return () => clearTimeout(t);
    }
  }, [state, load]);

  async function send(channel?: "email" | "phone") {
    setError(null);
    setBusy(true);
    const r = await api<{ masked: string | null; codeExpiresAt: string; resendAvailableAt: string }>("/api/auth/otp/send", {
      body: { channel, ...(captcha ? { captchaToken: captcha } : {}) },
    });
    setBusy(false);
    if (!r.ok) {
      if (r.error.code === "captcha") setNeedCaptcha(true);
      if (r.error.code === "otp_expired") setExpired(true);
      return setError(r.error.message);
    }
    setSends((n) => n + 1);
    if (CAPTCHA_ENABLED && sends + 1 >= 2) setNeedCaptcha(true);
    setNotice(r.data.masked ? `We sent a new code to ${r.data.masked}.` : "If an account matches, a new code is on its way.");
    setState((s) => s && { ...s, channel: channel ?? s.channel, codeExpiresAt: r.data.codeExpiresAt, resendAvailableAt: r.data.resendAvailableAt });
    setCode("");
  }

  async function verify(value = code) {
    if (value.length !== 6 || busy) return;
    setError(null);
    setBusy(true);
    const r = await api<{ next: string }>("/api/auth/otp/verify", { body: { code: value } });
    if (r.ok) return router.replace(r.data.next);
    setBusy(false);
    setCode("");
    setError(r.error.message);
    if (r.error.code === "otp_locked") setState((s) => s && { ...s, attemptsLeft: 0 });
    else setState((s) => s && { ...s, attemptsLeft: Math.max(0, s.attemptsLeft - 1) });
  }

  if (expired) {
    return (
      <div className="flex flex-col gap-4">
        <p>This verification has expired or was already completed.</p>
        <Link href="/auth/login" className="font-bold text-signal underline-offset-4 hover:underline">Start again from sign in</Link>
      </div>
    );
  }
  if (!state) return <div className="skeleton h-40" aria-busy aria-label="Loading" />;

  const heading = HEADINGS[state.purpose] ?? "Enter your code";
  const chosen = state.options.find((o) => o.channel === state.channel);

  if (!state.channel && state.options.length > 1) {
    return (
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold">Where should we send your code?</h2>
        {state.options.map((o) => (
          <button key={o.channel} disabled={busy} onClick={() => send(o.channel)}
            className="flex items-center gap-4 rounded-[var(--radius-panel)] bg-[var(--bg-raised)] p-4 text-left ring-1 ring-[var(--line)] hover:ring-signal">
            {o.channel === "email" ? <Mail className="size-6 text-signal" aria-hidden /> : <Smartphone className="size-6 text-bloom" aria-hidden />}
            <span><span className="block font-bold">{o.channel === "email" ? "Email" : "Text message"}</span><span className="text-[var(--fg-muted)]">{o.masked}</span></span>
          </button>
        ))}
        {error && <p role="alert" className="font-bold text-danger">{error}</p>}
      </div>
    );
  }

  const expiresIn = state.codeExpiresAt ? new Date(state.codeExpiresAt).getTime() - now : null;
  const resendIn = state.resendAvailableAt ? new Date(state.resendAvailableAt).getTime() - now : 0;
  const locked = state.attemptsLeft <= 0;

  return (
    <form onSubmit={(e) => { e.preventDefault(); void verify(); }} className="flex flex-col gap-6">
      <div>
        <h2 className="text-2xl font-bold">{heading}</h2>
        <p id="otp-help" className="mt-2 text-[var(--fg-muted)]">
          {state.purpose === "reset"
            ? "If an account matches what you entered, we sent a 6-digit code to the contact on file."
            : <>We sent a 6-digit code to <span className="font-bold text-[var(--fg)]">{chosen?.masked}</span>.</>}
        </p>
      </div>
      <OtpInput value={code} onChange={setCode} onComplete={(v) => void verify(v)} invalid={!!error} disabled={busy || locked} describedBy="otp-help otp-timer" />
      <p id="otp-timer" className="text-sm text-[var(--fg-muted)]" aria-live="polite">
        {expiresIn === null ? "Sending your code…" : expiresIn > 0 ? `Code expires in ${fmt(expiresIn)}.` : "This code has expired. Request a new one."}
        {!locked && state.attemptsLeft < 5 && ` ${state.attemptsLeft} attempt${state.attemptsLeft === 1 ? "" : "s"} left.`}
      </p>
      {notice && !error && <p role="status" className="text-sm text-mint">{notice}</p>}
      {error && <p role="alert" className="rounded-[var(--radius-control)] bg-danger/12 p-3 text-sm font-bold text-danger">{error}</p>}
      <Button type="submit" size="lg" loading={busy} disabled={code.length !== 6 || locked}>Verify</Button>
      {needCaptcha && <Turnstile action="otp_resend" onToken={setCaptcha} />}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <Button type="button" variant="ghost" size="sm" disabled={resendIn > 0 || busy || (needCaptcha && !captcha)} onClick={() => send(state.channel ?? undefined)}>
          {resendIn > 0 ? `Resend code in ${fmt(resendIn)}` : "Resend code"}
        </Button>
        {state.options.length > 1 && (
          <Button type="button" variant="ghost" size="sm" disabled={busy || resendIn > 0}
            onClick={() => send(state.channel === "email" ? "phone" : "email")}>
            Send to my {state.channel === "email" ? "phone" : "email"} instead
          </Button>
        )}
      </div>
    </form>
  );
}
