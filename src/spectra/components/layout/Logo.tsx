import Link from "next/link";
import { useId } from "react";
import { APP_NAME } from "@/spectra/lib/brand";
import { cn } from "@/spectra/lib/utils";

/** Prism mark: one beam in, a spectrum of interests out. */
export function LogoMark({ size = 34 }: { size?: number }) {
  // Unique id per instance: a gradient defined inside a hidden SVG won't paint elsewhere.
  const id = `prism-${useId().replace(/:/g, "")}`;
  const grad = `url(#${id})`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#c4b5fd" />
          <stop offset="0.45" stopColor="#9b5cff" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="#15141e" />
      <rect x="0.5" y="0.5" width="39" height="39" rx="11.5" stroke={grad} strokeOpacity="0.6" />
      <path d="M17 9 L28 29 H6 Z" fill={grad} />
      <path d="M22.5 19 L35 15" stroke="#ec4899" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M23.5 21 L35 21" stroke="#9b5cff" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M22.5 23 L35 27" stroke="#3b82f6" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link href="/home" className={cn("inline-flex items-center gap-2.5", className)} aria-label={`${APP_NAME} home`}>
      <LogoMark />
      {!compact && <span className="font-display text-xl font-bold tracking-tight text-white">{APP_NAME}</span>}
    </Link>
  );
}
