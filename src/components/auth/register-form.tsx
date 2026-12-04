"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { api } from "@/lib/client/api";
import { registerSchema, usernameSchema } from "@/lib/validation/schemas";
import { Button } from "@/components/ui/button";
import { Field, PasswordField } from "@/components/ui/field";
import { StrengthMeter } from "./strength-meter";
import { Turnstile } from "./turnstile";

type Form = {
  fullName: string; username: string; contactType: "email" | "phone"; email: string; phone: string;
  password: string; confirmPassword: string; dateOfBirth: string; acceptTerms: boolean; acceptPrivacy: boolean;
};

export function RegisterForm() {
  const router = useRouter();
  const [f, setF] = useState<Form>({
    fullName: "", username: "", contactType: "email", email: "", phone: "", password: "", confirmPassword: "",
    dateOfBirth: "", acceptTerms: false, acceptPrivacy: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [avail, setAvail] = useState<{ state: "idle" | "checking" | "ok" | "taken"; msg?: string }>({ state: "idle" });

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  // Debounced username availability check (server rate-limited).
  useEffect(() => {
    const u = f.username.trim();
    const local = usernameSchema.safeParse(u);
    if (!u || !local.success) {
      setAvail(u && !local.success ? { state: "taken", msg: local.error.issues[0]?.message } : { state: "idle" });
      return;
    }
    setAvail({ state: "checking" });
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await api<{ available: boolean; reason: string | null }>(`/api/auth/username-available?u=${encodeURIComponent(u)}`, { signal: ctrl.signal });
        if (r.ok) setAvail(r.data.available ? { state: "ok" } : { state: "taken", msg: r.data.reason ?? "That username is taken." });
        else setAvail({ state: "idle" });
      } catch { /* aborted */ }
    }, 450);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [f.username]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const payload = { ...f, captchaToken: captcha ?? "", email: f.contactType === "email" ? f.email : undefined, phone: f.contactType === "phone" ? f.phone : undefined };
    const local = registerSchema.safeParse(payload);
    if (!local.success) {
      const errs: Record<string, string> = {};
      for (const i of local.error.issues) errs[i.path.join(".")] ??= i.message;
      setErrors(errs);
      if (errs.captchaToken) setFormError(errs.captchaToken);
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setLoading(true);
    const r = await api<{ next: string }>("/api/auth/register", { body: payload });
    setLoading(false);
    setCaptchaReset((n) => n + 1);
    if (r.ok) return router.push(r.data.next);
    if (r.error.fields) setErrors(r.error.fields);
    setFormError(r.error.message);
  }

  const context = [f.username, f.fullName, f.email.split("@")[0] ?? ""];

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Field label="Full name" autoComplete="name" value={f.fullName} onChange={(e) => set("fullName", e.target.value)} error={errors.fullName} />
      <Field
        label="Username"
        autoComplete="username"
        autoCapitalize="off"
        spellCheck={false}
        value={f.username}
        onChange={(e) => set("username", e.target.value)}
        error={errors.username || (avail.state === "taken" ? avail.msg : undefined)}
        hint={
          avail.state === "ok" ? <span className="inline-flex items-center gap-1 text-mint"><Check className="size-4" aria-hidden />@{f.username.trim()} is available</span>
            : avail.state === "checking" ? "Checking…"
              : "3–30 letters, numbers, dots or underscores."
        }
        trailing={avail.state === "ok" ? <Check className="mr-3 size-5 text-mint" aria-hidden /> : avail.state === "taken" ? <X className="mr-3 size-5 text-danger" aria-hidden /> : undefined}
      />

      <div role="radiogroup" aria-label="Sign up with" className="grid grid-cols-2 gap-1 rounded-[var(--radius-control)] bg-[var(--bg-sunk)] p-1">
        {(["email", "phone"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={f.contactType === t}
            onClick={() => set("contactType", t)}
            className={`h-10 rounded-[calc(var(--radius-control)-4px)] text-sm font-bold transition-colors ${f.contactType === t ? "bg-signal text-white" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"}`}
          >
            {t === "email" ? "Email" : "Phone"}
          </button>
        ))}
      </div>
      {f.contactType === "email" ? (
        <Field label="Email address" type="email" autoComplete="email" inputMode="email" value={f.email} onChange={(e) => set("email", e.target.value)} error={errors.email} />
      ) : (
        <Field label="Phone number" type="tel" autoComplete="tel" placeholder="+91 98765 43210" value={f.phone} onChange={(e) => set("phone", e.target.value)} error={errors.phone} hint="Include your country code. You can add the other contact method later." />
      )}

      <div>
        <PasswordField label="Password" autoComplete="new-password" value={f.password} onChange={(e) => set("password", e.target.value)} error={errors.password} hint="At least 12 characters. A few random words make a strong, memorable passphrase." />
        <StrengthMeter password={f.password} context={context} />
      </div>
      <PasswordField label="Confirm password" autoComplete="new-password" value={f.confirmPassword} onChange={(e) => set("confirmPassword", e.target.value)} error={errors.confirmPassword} />
      <Field label="Date of birth" type="date" autoComplete="bday" value={f.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} error={errors.dateOfBirth} hint="You must be 13 or older. This isn't shown on your profile." />

      <fieldset className="flex flex-col gap-3 text-sm">
        <legend className="sr-only">Agreements</legend>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 size-4 accent-signal" checked={f.acceptTerms} onChange={(e) => set("acceptTerms", e.target.checked)} aria-invalid={!!errors.acceptTerms || undefined} />
          <span>I agree to the <Link href="/legal/terms" className="font-bold text-signal underline-offset-4 hover:underline" target="_blank">Terms of Service</Link></span>
        </label>
        {errors.acceptTerms && <p role="alert" className="font-bold text-danger">{errors.acceptTerms}</p>}
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 size-4 accent-signal" checked={f.acceptPrivacy} onChange={(e) => set("acceptPrivacy", e.target.checked)} aria-invalid={!!errors.acceptPrivacy || undefined} />
          <span>I've read the <Link href="/legal/privacy" className="font-bold text-signal underline-offset-4 hover:underline" target="_blank">Privacy Policy</Link></span>
        </label>
        {errors.acceptPrivacy && <p role="alert" className="font-bold text-danger">{errors.acceptPrivacy}</p>}
      </fieldset>

      <Turnstile action="register" onToken={setCaptcha} resetKey={captchaReset} />
      {formError && <p role="alert" className="rounded-[var(--radius-control)] bg-danger/12 p-3 text-sm font-bold text-danger">{formError}</p>}
      <Button type="submit" size="lg" loading={loading}>{loading ? "Creating account…" : "Create account"}</Button>
    </form>
  );
}
