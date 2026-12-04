"use client";

import { useState } from "react";
import { Lock, Users } from "lucide-react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

type C = { id: string; name: string; description: string; visibility: string; memberCount: number; membership: string | null; role: string | null };
type Cat = { id: string; name: string };

export function CommunitiesView({ initial, categories }: { initial: C[]; categories: Cat[] }) {
  const [items, setItems] = useState(initial);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: "", description: "", categoryId: categories[0]?.id ?? "", visibility: "public" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function membership(c: C) {
    setBusy(c.id);
    const leaving = !!c.membership;
    const r = await api<{ status: string | null }>(`/api/communities/${c.id}/membership`, { method: leaving ? "DELETE" : "POST" });
    setBusy(null);
    if (r.ok) {
      setItems((all) => all.map((x) => x.id === c.id ? {
        ...x, membership: r.data.status,
        memberCount: x.memberCount + (r.data.status === "active" && !leaving ? 1 : leaving && c.membership === "active" ? -1 : 0),
      } : x));
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setBusy("create");
    const r = await api<{ id: string; name: string }>("/api/communities", { body: form });
    setBusy(null);
    if (!r.ok) return setErrors(r.error.fields ?? { _: r.error.message });
    setItems((all) => [{ id: r.data.id, name: r.data.name, description: form.description, visibility: form.visibility, memberCount: 1, membership: "active", role: "owner" }, ...all]);
    setCreating(false);
    setForm((f) => ({ ...f, name: "", description: "" }));
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold">Communities</h1>
          <p className="mt-2 text-[var(--fg-muted)]">Groups built around a topic, with their own threads and rules.</p>
        </div>
        <Button onClick={() => setCreating((v) => !v)} variant={creating ? "secondary" : "primary"} aria-expanded={creating}>
          {creating ? "Cancel" : "Create a community"}
        </Button>
      </div>

      {creating && (
        <form onSubmit={create} className="mt-6 grid gap-4 rounded-[var(--radius-panel)] bg-[var(--bg-raised)] p-5 ring-1 ring-[var(--line)]">
          <Field label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} hint="3–40 letters, numbers or underscores. This can't be changed later." />
          <Field label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} error={errors.description} />
          <label className="flex flex-col gap-1.5 text-sm font-bold">Topic
            <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="h-12 rounded-[var(--radius-control)] bg-[var(--bg-sunk)] px-3 font-normal ring-1 ring-[var(--line)]">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <fieldset className="flex flex-wrap gap-4 text-sm"><legend className="mb-1.5 font-bold">Who can join</legend>
            {[["public", "Anyone"], ["restricted", "Anyone can request; moderators approve"], ["private", "Invite only (hidden)"]].map(([v, l]) => (
              <label key={v} className="inline-flex items-center gap-2"><input type="radio" name="vis" value={v} checked={form.visibility === v} onChange={() => setForm({ ...form, visibility: v! })} className="accent-signal" />{l}</label>
            ))}
          </fieldset>
          {errors._ && <p role="alert" className="font-bold text-danger">{errors._}</p>}
          <Button type="submit" loading={busy === "create"} className="justify-self-start">Create community</Button>
        </form>
      )}

      {items.length === 0 ? (
        <div className="py-20 text-center"><p className="font-display text-2xl font-bold">No communities yet</p><p className="mt-2 text-[var(--fg-muted)]">Start the first one for a topic you care about.</p></div>
      ) : (
        <ul className="mt-8 divide-y divide-[var(--line)]">
          {items.map((c) => (
            <li key={c.id} className="flex items-center gap-4 py-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mint/15 font-display text-xl font-bold text-mint" aria-hidden>{c.name[0]?.toUpperCase()}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold">v/{c.name} {c.visibility !== "public" && <Lock className="inline size-4 text-[var(--fg-muted)]" aria-label="Restricted" />}</p>
                <p className="truncate text-sm text-[var(--fg-muted)]">{c.description || "No description yet."}</p>
                <p className="text-sm text-[var(--fg-muted)]"><Users className="inline size-4" aria-hidden /> {c.memberCount.toLocaleString()} member{c.memberCount === 1 ? "" : "s"}</p>
              </div>
              {c.role === "owner" ? <span className="text-sm font-bold text-mint">Owner</span> : (
                <Button size="sm" variant={c.membership ? "secondary" : "primary"} loading={busy === c.id} onClick={() => membership(c)}>
                  {c.membership === "active" ? "Leave" : c.membership === "requested" ? "Cancel request" : c.visibility === "restricted" ? "Request to join" : "Join"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
