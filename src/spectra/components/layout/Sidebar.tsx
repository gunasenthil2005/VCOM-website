"use client";

import { motion } from "framer-motion";
import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "@/spectra/context/AppProvider";
import { getCategory } from "@/spectra/lib/data";
import { useNotifications } from "@/spectra/context/Notifications";
import { cn } from "@/spectra/lib/utils";
import { Logo, LogoMark } from "./Logo";
import { isActive, NAV_ITEMS } from "./navItems";

/** Desktop / tablet sidebar. Icon-only on tablets (md), full on laptops (lg+). */
export function Sidebar() {
  const pathname = usePathname();
  const { interests } = useApp();
  const { unread } = useNotifications();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-20 flex-col border-r border-white/[0.06] bg-ink-900/80 backdrop-blur-xl md:flex lg:w-64">
      <div className="flex h-16 items-center justify-center px-5 lg:justify-start">
        <Logo className="hidden lg:inline-flex" />
        <Link href="/home" className="lg:hidden" aria-label="Home">
          <LogoMark />
        </Link>
      </div>

      <nav className="mt-4 flex flex-col gap-1 px-3" aria-label="Main">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              className={cn(
                "group relative flex h-12 items-center justify-center gap-3.5 rounded-2xl px-3.5 text-sm font-semibold transition-colors lg:justify-start",
                active ? "text-white" : "text-white/55 hover:bg-white/[0.04] hover:text-white"
              )}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-active"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-gradient-to-r from-accent/25 via-accent/10 to-transparent ring-1 ring-accent/40"
                />
              )}
              {active && <span className="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-accent shadow-[0_0_12px_#9b5cff]" />}
              <span className="relative">
                <Icon className={cn("h-[22px] w-[22px]", active && "text-accent-soft")} strokeWidth={active ? 2.4 : 2} />
                {item.href === "/notifications" && unread > 0 && (
                  <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-hot-pink ring-2 ring-ink-900" />
                )}
              </span>
              <span className="relative hidden lg:inline">{item.label}</span>
              {item.href === "/notifications" && unread > 0 && (
                <span className="relative ml-auto hidden rounded-full bg-hot-pink/20 px-2 py-0.5 text-[10px] font-bold text-pink-300 lg:inline">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Interests shortcut list (laptop+) */}
      <div className="mt-8 hidden min-h-0 flex-1 flex-col px-5 lg:flex">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-white/35">Your interests</p>
        <div className="scrollbar-none -mx-2 flex min-h-0 flex-col gap-0.5 overflow-y-auto">
          {interests.map((id) => {
            const c = getCategory(id);
            if (!c) return null;
            const active = pathname === `/category/${id}`;
            return (
              <Link
                key={id}
                href={`/category/${id}`}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-2 py-2 text-sm transition-colors",
                  active ? "bg-white/[0.06] text-white" : "text-white/60 hover:bg-white/[0.04] hover:text-white"
                )}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundImage: `linear-gradient(135deg, ${c.from}, ${c.to})`, boxShadow: `0 0 10px ${c.from}` }} />
                {c.name}
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mt-auto p-3 lg:p-4">
        <Link
          href="/interests"
          title="Customize feed"
          className="border-gradient group flex items-center justify-center gap-3 rounded-2xl bg-ink-800/80 p-3 transition hover:bg-ink-700 lg:justify-start"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-pink">
            <SlidersHorizontal className="h-4 w-4 text-white" />
          </span>
          <span className="hidden lg:block">
            <span className="block text-sm font-semibold text-white">Customize feed</span>
            <span className="block text-xs text-white/45">{interests.length} interests selected</span>
          </span>
        </Link>
      </div>
    </aside>
  );
}
