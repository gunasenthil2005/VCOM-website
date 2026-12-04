import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  /** Gradient colours for the icon chip */
  from?: string;
  to?: string;
  href?: string;
  actionLabel?: string;
  right?: ReactNode;
}

export function SectionHeader({ title, subtitle, icon: Icon, from = "#9b5cff", to = "#3b82f6", href, actionLabel = "View all", right }: SectionHeaderProps) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && (
          <span
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl shadow-lg"
            style={{ backgroundImage: `linear-gradient(135deg, ${from}, ${to})`, boxShadow: `0 6px 20px -6px ${from}` }}
          >
            <Icon className="h-[18px] w-[18px] text-white" strokeWidth={2.2} />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="truncate font-display text-lg font-semibold tracking-tight text-white sm:text-xl">{title}</h2>
          {subtitle && <p className="truncate text-xs text-white/50 sm:text-sm">{subtitle}</p>}
        </div>
      </div>
      {right}
      {href && (
        <Link
          href={href}
          className="group inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white/70 ring-1 ring-white/10 transition hover:bg-white/[0.06] hover:text-white hover:ring-accent/50 sm:text-sm"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
