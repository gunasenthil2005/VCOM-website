"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { StrengthMeter } from "./strength-meter";
import { Turnstile } from "./turnstile";
import { CAPTCHA_ENABLED } from "@/lib/security/captcha-flag";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!identifier.trim()) return setError("Enter your username, email or phone number.");
    if (CAPTCHA_ENABLED && !captcha) return setError("Complete the verification check first.");
    setLoading(true);
    const r = await api<{ next: string }>("/api/auth/forgot-password", { body: { identifier, captchaToken: captcha ?? "" } });
    setLoading(false);
    setReset((n) => n + 1);
    if (r.ok) return router.push(r.data.next);
    setError(r.error.message);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Field label="Username, email or phone" autoComplete="username" autoCapitalize="off" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
      <Turnstile action="forgot" onToken={setCaptcha} resetKey={reset} />
      {error && <p role="alert" className="text-sm font-bold text-danger">{error}</p>}
      <Button type="submit" size="lg" loading={loading}>Send reset code</Button>
    </form>
  );
}

export function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setErrors({});
    if (password !== confirm) return setErrors({ confirmPassword: "Passwords don't match." });
    setLoading(true);
    const r = await api<{ next: string }>("/api/auth/reset-password", { body: { password, confirmPassword: confirm } });
    setLoading(false);
    if (r.ok) return router.replace(r.data.next);
    if (r.error.fields) setErrors(r.error.fields);
    setError(r.error.message);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div>
        <PasswordField label="New password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="At least 12 characters. You can't reuse a recent VCOM password." />
        <StrengthMeter password={password} />
      </div>
      <PasswordField label="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirmPassword} />
      {error && !errors.password && <p role="alert" className="text-sm font-bold text-danger">{error}</p>}
      <Button type="submit" size="lg" loading={loading}>Update password</Button>
      <p className="text-sm text-[var(--fg-muted)]">For your safety, every device will be signed out and you'll sign in again.</p>
    </form>
  );
}
