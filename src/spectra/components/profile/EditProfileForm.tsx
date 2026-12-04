"use client";

import { Check, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/client/api";
import { usernameSchema } from "@/lib/validation/schemas";
import { cn } from "@/spectra/lib/utils";
import type { MyProfile } from "./useMyProfile";

const field =
  "h-11 w-full rounded-2xl bg-white/[0.05] px-4 text-sm text-white ring-1 ring-white/10 placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-accent";

/**
 * Edit display name, username (the public profile ID) and bio. Saves with
 * PATCH /api/me, which updates the same database record — the internal user ID
 * never changes. Username availability is checked live and again on save.
 */
export function EditProfileForm({ profile, onSaved, onCancel }: { profile: MyProfile; onSaved: (p: MyProfile) => void; onCancel?: () => void }) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [avail, setAvail] = useState<"idle" | "checking" | "ok" | "taken">("idle");

  useEffect(() => {
    const u = username.trim();
    if (!u || u.toLowerCase() === profile.username.toLowerCase()) return setAvail("idle");
    const local = usernameSchema.safeParse(u);
    if (!local.success) {
      setAvail("taken");
      setErrors((e) => ({ ...e, username: local.error.issues[0]?.message ?? "Invalid username." }));
      return;
    }
    setErrors((e) => ({ ...e, username: "" }));
    setAvail("checking");
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await api<{ available: boolean; reason: string | null }>(`/api/auth/username-available?u=${encodeURIComponent(u)}`, { signal: ctrl.signal });
        if (r.ok) {
          setAvail(r.data.available ? "ok" : "taken");
          if (!r.data.available) setErrors((e) => ({ ...e, username: r.data.reason ?? "That username is taken." }));
        } else setAvail("idle");
      } catch { /* aborted */ }
    }, 400);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [username, profile.username]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const body: Record<string, string> = {};
    if (fullName.trim() !== profile.fullName) body.fullName = fullName.trim();
    if (username.trim() !== profile.username) body.username = username.trim();
    if (bio.trim() !== profile.bio) body.bio = bio.trim();
    if (!Object.keys(body).length) return onCancel?.();
    setSaving(true);
    const r = await api<MyProfile>("/api/me", { method: "PATCH", body });
    setSaving(false);
    if (!r.ok) {
      setErrors(r.error.fields ?? {});
      return setFormError(r.error.message);
    }
    onSaved(r.data);
  }

  return (
    <form onSubmit={save} noValidate className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-white/60">Name</span>
        <input className={field} value={fullName} maxLength={80} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
        {errors.fullName && <span role="alert" className="text-xs font-semibold text-hot-pink">{errors.fullName}</span>}
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-white/60">Username (your public profile ID)</span>
        <span className="relative block">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-white/40">@</span>
          <input className={cn(field, "pl-8 pr-10")} value={username} maxLength={30} autoCapitalize="off" spellCheck={false}
            onChange={(e) => setUsername(e.target.value)} aria-invalid={!!errors.username || undefined} />
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            {avail === "checking" && <Loader2 className="h-4 w-4 animate-spin text-white/50" />}
            {avail === "ok" && <Check className="h-4 w-4 text-emerald-400" aria-label="Available" />}
            {avail === "taken" && <X className="h-4 w-4 text-hot-pink" aria-label="Not available" />}
          </span>
        </span>
        {errors.username ? <span role="alert" className="text-xs font-semibold text-hot-pink">{errors.username}</span>
          : <span className="text-xs text-white/40">3–30 letters, numbers, dots or underscores. Must be unique.</span>}
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-white/60">Bio</span>
        <textarea className={cn(field, "h-24 resize-none py-3")} value={bio} maxLength={300} onChange={(e) => setBio(e.target.value)} />
        <span className="text-xs text-white/40">{bio.length}/300</span>
      </label>
      <p className="text-xs text-white/40">User ID <span className="font-mono text-white/60">{profile.id}</span> can't be changed.</p>
      {formError && <p role="alert" className="rounded-2xl bg-hot-pink/10 px-4 py-2.5 text-sm font-semibold text-hot-pink">{formError}</p>}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="inline-flex h-10 items-center rounded-full bg-white/[0.06] px-4 text-sm font-semibold text-white/80 ring-1 ring-white/10 hover:text-white">
            Cancel
          </button>
        )}
        <button type="submit" disabled={saving || avail === "taken" || avail === "checking"}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white disabled:opacity-50">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save changes
        </button>
      </div>
    </form>
  );
}
