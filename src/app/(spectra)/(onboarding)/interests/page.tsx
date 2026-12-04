"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { CategoryId } from "@/spectra/types";
import { useApp } from "@/spectra/context/AppProvider";
import { categories, getCategory } from "@/spectra/lib/data";
import { cn } from "@/spectra/lib/utils";
import { Button } from "@/spectra/components/ui/Button";
import { InterestCard } from "@/spectra/components/interests/InterestCard";
import { Logo } from "@/spectra/components/layout/Logo";

const RECOMMENDED_MIN = 3;

/**
 * Screen 1 — Interest Selection.
 * Shown after first sign-in, and reachable later via "Customize feed" to edit interests.
 */
export default function InterestsPage() {
  const router = useRouter();
  const { ready, interests, setInterests } = useApp();
  const [selected, setSelected] = useState<CategoryId[]>([]);
  const isEditing = ready && interests.length > 0;

  // Pre-fill with saved interests when editing
  useEffect(() => {
    if (ready) setSelected(interests);
  }, [ready, interests]);

  const toggle = (id: CategoryId) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const allSelected = selected.length === categories.length;

  const handleContinue = () => {
    if (!selected.length) return;
    // Keep the order the user picked them in — it becomes the order of Home sections.
    setInterests(selected);
    router.push("/home");
  };

  return (
    <div className="relative min-h-dvh overflow-hidden">
      {/* Ambient background */}
      <div aria-hidden className="pointer-events-none fixed inset-0">
        <div className="absolute -left-40 top-[-10%] h-[38rem] w-[38rem] animate-float rounded-full bg-accent/25 blur-[120px]" />
        <div className="absolute -right-40 top-[20%] h-[32rem] w-[32rem] animate-float-slow rounded-full bg-electric-blue/20 blur-[120px]" />
        <div className="absolute bottom-[-20%] left-[30%] h-[30rem] w-[30rem] animate-float rounded-full bg-hot-pink/15 blur-[120px]" />
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
      </div>

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        {isEditing && (
          <Link href="/home" className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/60 transition hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to feed
          </Link>
        )}
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-5 pb-40 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mx-auto max-w-3xl pt-6 text-center sm:pt-10"
        >
          <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] px-3.5 py-1.5 text-xs font-semibold text-accent-soft ring-1 ring-accent/30">
            <Sparkles className="h-3.5 w-3.5" />
            {isEditing ? "Tune your feed" : "Step 1 of 1 · Personalise"}
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
            Your World.
            <br />
            <span className="text-gradient">Your Interests.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-white/60 sm:text-lg">
            Choose what you love. We&apos;ll bring the content that matters to you.
          </p>
        </motion.div>

        <div className="mt-10 flex items-center justify-between gap-4 sm:mt-14">
          <p className="text-sm text-white/50">
            Pick at least <span className="font-semibold text-white">{RECOMMENDED_MIN}</span> for the best feed
          </p>
          <button
            type="button"
            onClick={() => setSelected(allSelected ? [] : categories.map((c) => c.id))}
            className="rounded-full px-3 py-1.5 text-sm font-semibold text-accent-soft ring-1 ring-accent/30 transition hover:bg-accent/10"
          >
            {allSelected ? "Clear all" : "Select all"}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {categories.map((c, i) => (
            <InterestCard key={c.id} category={c} index={i} selected={selected.includes(c.id)} onToggle={() => toggle(c.id)} />
          ))}
        </div>
      </main>

      {/* Sticky action bar */}
      <motion.div
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        transition={{ delay: 0.4, type: "spring", stiffness: 200, damping: 24 }}
        className="fixed inset-x-0 bottom-0 z-20 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6"
      >
        <div className="glass border-gradient mx-auto flex max-w-3xl items-center gap-4 rounded-full py-2.5 pl-5 pr-2.5 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="hidden -space-x-2 sm:flex">
              <AnimatePresence initial={false}>
                {selected.slice(-5).map((id) => {
                  const c = getCategory(id);
                  if (!c) return null;
                  const Icon = c.icon;
                  return (
                    <motion.span
                      key={id}
                      layout
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0, opacity: 0 }}
                      className="grid h-8 w-8 place-items-center rounded-full ring-2 ring-ink-900"
                      style={{ backgroundImage: `linear-gradient(135deg, ${c.from}, ${c.to})` }}
                    >
                      <Icon className="h-3.5 w-3.5 text-white" />
                    </motion.span>
                  );
                })}
              </AnimatePresence>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">
                <motion.span key={selected.length} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block tabular-nums text-accent-soft">
                  {selected.length}
                </motion.span>{" "}
                of {categories.length} selected
              </p>
              <p className={cn("truncate text-xs", selected.length >= RECOMMENDED_MIN ? "text-emerald-400" : "text-white/45")}>
                {selected.length === 0
                  ? "Tap a card to start"
                  : selected.length < RECOMMENDED_MIN
                    ? `${RECOMMENDED_MIN - selected.length} more for a richer feed`
                    : "Great mix — your feed is ready"}
              </p>
            </div>
          </div>
          <Button size="lg" disabled={selected.length === 0} onClick={handleContinue} className="shrink-0">
            {isEditing ? "Save changes" : "Continue"} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
