"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { Turnstile } from "./turnstile";
import { CAPTCHA_ENABLED } from "@/lib/security/captcha-flag";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) return setError("Enter your username, email or phone, and your password.");
    if (CAPTCHA_ENABLED && !captcha) return setError("Complete the verification check below the form.");
    setLoading(true);
    const r = await api<{ next: string }>("/api/auth/login", { body: { identifier, password, rememberMe, captchaToken: captcha ?? "" } });
    setLoading(false);
    setCaptchaReset((n) => n + 1); // tokens are single-use
    if (r.ok) return router.push(r.data.next);
    if (r.error.code === "rate_limited" && r.error.retryAfterSec) {
      const mins = Math.ceil(r.error.retryAfterSec / 60);
      return setError(`Too many sign-in attempts. Try again in about ${mins} minute${mins === 1 ? "" : "s"}.`);
    }
    setError(r.error.message);
    setPassword("");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-describedby={error ? "login-error" : undefined}>
      {params.get("reset") === "1" && (
        <p role="status" className="rounded-[var(--radius-control)] bg-mint/15 p-3 text-sm">Password updated. Sign in with your new password.</p>
      )}
      {params.get("expired") === "1" && (
        <p role="status" className="rounded-[var(--radius-control)] bg-warn/15 p-3 text-sm">You were signed out after a period of inactivity.</p>
      )}
      <Field
        label="Username, email or phone"
        name="identifier"
        autoComplete="username"
        autoCapitalize="off"
        spellCheck={false}
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
        hint="Include the country code for phone numbers, e.g. +91."
      />
      <PasswordField label="Password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <div className="flex items-center justify-between gap-4 text-sm">
        <label className="inline-flex cursor-pointer items-center gap-2">
          <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="size-4 accent-signal" />
          Keep me signed in for 7 days
        </label>
        <Link href="/auth/forgot-password" className="font-bold text-signal underline-offset-4 hover:underline">Forgot password?</Link>
      </div>
      <Turnstile action="login" onToken={setCaptcha} resetKey={captchaReset} />
      {error && <p id="login-error" role="alert" className="rounded-[var(--radius-control)] bg-danger/12 p-3 text-sm font-bold text-danger">{error}</p>}
      <Button type="submit" size="lg" loading={loading}>{loading ? "Checking…" : "Sign in"}</Button>
    </form>
  );
}
