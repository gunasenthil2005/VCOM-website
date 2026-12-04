"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/spectra/lib/utils";
import { useNotifications } from "@/spectra/context/Notifications";
import { isActive, NAV_ITEMS } from "./navItems";

/** Mobile bottom navigation. Upload is the raised centre action. */
export function BottomNav() {
  const pathname = usePathname();
  const { unread } = useNotifications();

  return (
    <nav
      aria-label="Main"
      className="glass fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.07] pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          const isUpload = item.href === "/upload";

          if (isUpload) {
            return (
              <li key={item.href}>
                <Link href={item.href} aria-label={item.label} className="relative -mt-6 grid h-14 w-14 place-items-center rounded-2xl bg-brand shadow-[0_10px_30px_-6px_rgba(155,92,255,0.9)] ring-4 ring-ink-950">
                  <Icon className="h-6 w-6 text-white" strokeWidth={2.4} />
                </Link>
              </li>
            );
          }

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-label={item.label}
                className={cn("relative flex w-14 flex-col items-center gap-1 py-1 text-[10px] font-semibold", active ? "text-white" : "text-white/45")}
              >
                <span className="relative">
                  <Icon className={cn("h-[22px] w-[22px]", active && "text-accent-soft")} strokeWidth={active ? 2.4 : 2} />
                  {item.href === "/notifications" && unread > 0 && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-hot-pink" />}
                </span>
                {item.label === "Notifications" ? "Alerts" : item.label}
                {active && (
                  <motion.span
                    layoutId="bottom-active"
                    className="absolute -top-2 h-0.5 w-6 rounded-full bg-accent shadow-[0_0_10px_#9b5cff]"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
