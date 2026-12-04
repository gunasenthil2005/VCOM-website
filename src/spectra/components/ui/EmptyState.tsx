import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, children }: EmptyStateProps) {
  return (
    <div className="border-gradient flex flex-col items-center rounded-3xl bg-ink-850/70 px-6 py-12 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-accent/15 text-accent-soft ring-1 ring-accent/30">
        <Icon className="h-6 w-6" />
      </span>
      <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-white/55">{description}</p>
      {children && <div className="mt-6 w-full">{children}</div>}
    </div>
  );
}
