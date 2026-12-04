"use client";

import { estimateStrength } from "@/lib/security/password-strength";

const COLORS = ["bg-danger", "bg-danger", "bg-warn", "bg-mint", "bg-mint"];

/** Advisory only — the server runs the authoritative policy plus the breach check. */
export function StrengthMeter({ password, context = [] }: { password: string; context?: string[] }) {
  if (!password) return null;
  const s = estimateStrength(password, context);
  return (
    <div className="mt-1" aria-live="polite">
      <div className="flex gap-1" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < Math.max(1, s.score) ? COLORS[s.score] : "bg-[var(--line)]"}`} />
        ))}
      </div>
      <p className="mt-1.5 text-sm text-[var(--fg-muted)]">
        <span className="font-bold text-[var(--fg)]">{s.label}.</span> {s.feedback[0] ?? "Nice — that's hard to guess."}
      </p>
    </div>
  );
}
