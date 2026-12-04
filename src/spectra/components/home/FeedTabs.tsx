"use client";

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/spectra/lib/utils";

export interface FeedTab {
  id: string;
  label: string;
  icon?: LucideIcon;
  /** Dot colour for category tabs */
  color?: string;
}

interface FeedTabsProps {
  tabs: FeedTab[];
  active: string;
  onChange: (id: string) => void;
}

/** Sticky, horizontally scrollable category navigation with an animated pill. */
export function FeedTabs({ tabs, active, onChange }: FeedTabsProps) {
  const container = useRef<HTMLDivElement>(null);

  // Keep the active tab in view on small screens
  useEffect(() => {
    const el = container.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [active]);

  return (
    <div className="sticky top-16 z-20 -mx-4 bg-ink-950/80 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div ref={container} role="tablist" aria-label="Feed" className="scrollbar-none flex gap-2 overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = tab.id === active;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              data-tab={tab.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => onChange(tab.id)}
              className={cn(
                "relative flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
                isActive ? "text-white" : "bg-white/[0.04] text-white/60 ring-1 ring-white/[0.06] hover:bg-white/[0.08] hover:text-white"
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="feed-tab-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-full bg-brand shadow-[0_6px_24px_-6px_rgba(155,92,255,0.9)]"
                />
              )}
              <span className="relative flex items-center gap-2">
                {Icon && <Icon className="h-4 w-4" />}
                {tab.color && !isActive && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tab.color }} />}
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
