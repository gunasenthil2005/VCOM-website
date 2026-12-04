/**
 * Original VCOM mark: a "V" formed by two overlapping speech-bubble tails —
 * two voices meeting. Uses currentColor plus the Bloom accent.
 */
export function Logo({ className = "", withWord = true }: { className?: string; withWord?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <path d="M4 6h10a4 4 0 0 1 4 4v0L11 26 4 10a3 3 0 0 1 0-4Z" fill="#5b5bf7" />
        <path d="M28 6H18a4 4 0 0 0-4 4v0l7 16 7-16a3 3 0 0 0 0-4Z" fill="#ff4f9a" fillOpacity=".92" />
      </svg>
      {withWord && <span className="font-display text-xl font-extrabold tracking-tight">vcom</span>}
      <span className="sr-only">VCOM</span>
    </span>
  );
}
