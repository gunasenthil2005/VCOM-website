"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Check, Flame, Search, Plus, Info } from "lucide-react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "./category-icon";
import type { CategoryView } from "@/services/categories";

/**
 * Category cards tilt in 3D under the pointer (CSS perspective — no WebGL
 * needed for 24 cards, so it stays light on phones). Tilt is disabled for
 * reduced motion via the global rule and for touch input.
 */
function TiltCard({ c, selected, onToggle }: { c: CategoryView; selected: boolean; onToggle: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.transform = `perspective(700px) rotateX(${(-y * 10).toFixed(2)}deg) rotateY(${(x * 12).toFixed(2)}deg) translateZ(6px)`;
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ""; };
  return (
    <button
      ref={ref}
      type="button"
      onClick={onToggle}
      onPointerMove={onMove}
      onPointerLeave={reset}
      aria-pressed={selected}
      className="group relative flex min-h-44 flex-col rounded-[var(--radius-panel)] bg-[var(--bg-raised)] p-5 text-left ring-1 ring-[var(--line)] transition-[transform,box-shadow] duration-200 [transform-style:preserve-3d] hover:shadow-[var(--shadow-lift)] aria-pressed:ring-2 aria-pressed:ring-signal"
      style={{ ["--h" as string]: c.hue }}
    >
      <span
        className="grid size-14 place-items-center rounded-2xl text-white [transform:translateZ(24px)]"
        style={{ background: `linear-gradient(140deg, hsl(${c.hue} 80% 64%), hsl(${(c.hue + 40) % 360} 75% 46%))`, boxShadow: `0 10px 24px -10px hsl(${c.hue} 80% 50% / .8)` }}
      >
        <CategoryIcon name={c.icon} className="size-7" />
      </span>
      <span className="mt-4 text-lg font-bold leading-snug">{c.name}</span>
      <span className="mt-1 text-sm text-[var(--fg-muted)]">{c.description}</span>
      <span className="mt-auto flex items-center gap-3 pt-4 text-sm text-[var(--fg-muted)]">
        {c.communityCount > 0 && <span>{c.communityCount.toLocaleString()} communit{c.communityCount === 1 ? "y" : "ies"}</span>}
        {c.trending && <span className="inline-flex items-center gap-1 font-bold text-bloom"><Flame className="size-4" aria-hidden />Trending</span>}
        {c.sensitive && <span className="inline-flex items-center gap-1"><Info className="size-4" aria-hidden />Not medical advice</span>}
      </span>
      <span className={`absolute top-4 right-4 grid size-8 place-items-center rounded-full ${selected ? "bg-signal text-white" : "ring-1 ring-[var(--line)] text-[var(--fg-muted)]"}`} aria-hidden>
        {selected ? <Check className="size-4" /> : <Plus className="size-4" />}
      </span>
      <span className="sr-only">{selected ? "Following" : "Not following"}</span>
    </button>
  );
}

export function DiscoverGrid({ categories, onboarding }: { categories: CategoryView[]; onboarding: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(() => new Set(categories.filter((c) => c.following).map((c) => c.id)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? categories.filter((c) => `${c.name} ${c.description}`.toLowerCase().includes(t)) : categories;
  }, [q, categories]);

  const toggle = (id: string) => setSelected((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  async function save(skip = false) {
    setSaving(true);
    setError(null);
    const r = await api("/api/interests", { method: "PUT", body: { categoryIds: skip ? [] : [...selected] } });
    setSaving(false);
    if (!r.ok) return setError(r.error.message);
    router.push("/home");
  }

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-5 flex flex-col gap-3 bg-[var(--bg)]/90 px-5 py-4 backdrop-blur sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search topics</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-[var(--fg-muted)]" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search topics"
            className="h-12 w-full rounded-[var(--radius-chip)] bg-[var(--bg-sunk)] pr-4 pl-12 ring-1 ring-[var(--line)] focus:ring-2 focus:ring-signal focus:outline-none" />
        </label>
        <div className="flex items-center gap-3">
          <span className="text-sm text-[var(--fg-muted)]" aria-live="polite">{selected.size} selected</span>
          {onboarding && <Button variant="ghost" onClick={() => save(true)} disabled={saving}>Skip for now</Button>}
          <Button onClick={() => save(false)} loading={saving} disabled={selected.size === 0 && onboarding}>
            {onboarding ? "Continue to your feed" : "Save interests"}
          </Button>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 font-bold text-danger">{error}</p>}
      {visible.length === 0 ? (
        <p className="py-16 text-center text-[var(--fg-muted)]">No topics match “{q}”. Try a shorter word.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => (
            <li key={c.id}><TiltCard c={c} selected={selected.has(c.id)} onToggle={() => toggle(c.id)} /></li>
          ))}
        </ul>
      )}
    </div>
  );
}
