"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import type { Category } from "@/spectra/types";
import { cn } from "@/spectra/lib/utils";

interface InterestCardProps {
  category: Category;
  selected: boolean;
  onToggle: () => void;
  index: number;
}

/** Selectable illustrated category card for onboarding. */
export function InterestCard({ category, selected, onToggle, index }: InterestCardProps) {
  const Icon = category.icon;

  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onToggle}
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: selected ? 1.02 : 1 }}
      whileHover={{ y: -6 }}
      whileTap={{ scale: 0.96 }}
      transition={{
        opacity: { delay: 0.15 + index * 0.04, duration: 0.4 },
        y: { type: "spring", stiffness: 300, damping: 22, delay: 0.15 + index * 0.04 },
        scale: { type: "spring", stiffness: 400, damping: 20 },
      }}
      className={cn(
        "group relative aspect-[4/5] overflow-hidden rounded-3xl bg-ink-850 text-left outline-none transition-shadow duration-300 sm:aspect-[5/6]",
        selected ? "glow-ring" : "ring-1 ring-white/[0.07] hover:ring-white/20"
      )}
    >
      {/* Illustration */}
      <div
        className={cn("absolute inset-0 transition-opacity duration-500", selected ? "opacity-100" : "opacity-55 group-hover:opacity-80")}
        style={{
          backgroundImage: `radial-gradient(120% 80% at 80% 0%, ${category.from}cc, transparent 60%), radial-gradient(90% 70% at 0% 100%, ${category.to}aa, transparent 65%)`,
        }}
      />
      <div className="bg-grid absolute inset-0 opacity-50 [mask-image:radial-gradient(circle_at_70%_30%,black,transparent_70%)]" />

      {/* Orbiting rings */}
      <div className="absolute right-[-18%] top-[-12%] h-[75%] w-[75%] rounded-full border border-white/10" />
      <div className="absolute right-[-4%] top-[2%] h-[48%] w-[48%] rounded-full border border-white/10" />

      {/* Hero icon */}
      <motion.div
        animate={selected ? { rotate: [0, -8, 8, 0], scale: [1, 1.12, 1] } : { rotate: 0, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="absolute right-[10%] top-[12%]"
      >
        <span
          className="grid h-16 w-16 place-items-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur-md sm:h-[72px] sm:w-[72px]"
          style={{ boxShadow: `0 16px 40px -10px ${category.from}` }}
        >
          <Icon className="h-8 w-8 text-white drop-shadow-[0_2px_10px_rgba(255,255,255,0.4)] sm:h-9 sm:w-9" strokeWidth={1.8} />
        </span>
      </motion.div>
      <Icon aria-hidden className="absolute -bottom-6 -left-6 h-32 w-32 text-white/[0.06]" strokeWidth={1} />

      {/* Label */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink-950/90 via-ink-950/40 to-transparent p-4 pt-10">
        <p className="font-display text-base font-semibold text-white sm:text-lg">{category.name}</p>
        <p className="text-xs text-white/60">{category.tagline}</p>
      </div>

      {/* Check badge */}
      <AnimatePresence>
        {selected && (
          <motion.span
            initial={{ scale: 0, rotate: -90 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 90 }}
            transition={{ type: "spring", stiffness: 500, damping: 22 }}
            className="absolute left-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-accent shadow-[0_0_20px_#9b5cff]"
          >
            <Check className="h-4 w-4 text-white" strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
