/**
 * Honest placeholder for navigation destinations whose backend/UI is not
 * implemented yet. Tracked in docs/TASKS.md — never shown as a working feature.
 */
export function NotBuilt({ title, phase, detail }: { title: string; phase: string; detail: string }) {
  return (
    <div className="mx-auto max-w-2xl py-16">
      <h1 className="text-4xl font-extrabold">{title}</h1>
      <p className="mt-4 text-lg text-[var(--fg-muted)]">{detail}</p>
      <p className="mt-6 inline-block rounded-[var(--radius-chip)] bg-warn/15 px-4 py-1.5 text-sm font-bold text-warn">Not built yet · planned for {phase}</p>
    </div>
  );
}
