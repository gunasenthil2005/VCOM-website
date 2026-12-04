"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Heart, MessageCircle, Play, Send, ArrowBigUp } from "lucide-react";
import { useState } from "react";

const MODES = [
  { id: "watch", label: "Watch & make", line: "Vertical videos that start when you scroll to them and pause when you move on." },
  { id: "discuss", label: "Discuss", line: "Threads inside communities, sorted by what's new, what's hot, or what people valued most." },
  { id: "message", label: "Message", line: "One-to-one conversations. People you don't follow land in requests, not your inbox." },
] as const;
type Mode = (typeof MODES)[number]["id"];

/** Interactive feature preview — static mock UI, motion only in response to the user's choice. */
export function ModePreview() {
  const [mode, setMode] = useState<Mode>("watch");
  const reduce = useReducedMotion();
  const current = MODES.find((m) => m.id === mode)!;

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,26rem)_1fr]">
      <div>
        <div role="tablist" aria-label="VCOM features" className="flex flex-col gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              role="tab"
              id={`tab-${m.id}`}
              aria-selected={mode === m.id}
              aria-controls="mode-panel"
              onClick={() => setMode(m.id)}
              className={`font-display text-left text-3xl font-bold transition-colors sm:text-4xl ${mode === m.id ? "text-[var(--fg)]" : "text-[var(--fg-muted)]/60 hover:text-[var(--fg-muted)]"}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="mt-6 max-w-sm text-lg text-[var(--fg-muted)]" aria-live="polite">{current.line}</p>
      </div>

      <div id="mode-panel" role="tabpanel" aria-labelledby={`tab-${mode}`}
        className="relative grid min-h-[26rem] place-items-center overflow-hidden rounded-[var(--radius-stage)] bg-[var(--bg-sunk)] p-6 ring-1 ring-[var(--line)]">
        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-sm"
          >
            {mode === "watch" && (
              <div className="mx-auto aspect-[9/16] w-56 overflow-hidden rounded-[var(--radius-panel)] bg-gradient-to-b from-[#3a1650] to-ink p-4 text-white shadow-[var(--shadow-lift)]">
                <div className="flex h-full flex-col justify-between">
                  <span className="self-end rounded-[var(--radius-chip)] bg-black/30 px-2 py-0.5 text-xs">0:14</span>
                  <Play className="size-12 self-center fill-white" aria-hidden />
                  <div>
                    <p className="font-bold">@meera.cooks</p>
                    <p className="text-sm opacity-85">Three-minute tadka, no special pan needed #foodandcooking</p>
                    <div className="mt-3 flex gap-4 text-sm"><span className="inline-flex items-center gap-1"><Heart className="size-4 fill-bloom text-bloom" aria-hidden />2.1k</span><span className="inline-flex items-center gap-1"><MessageCircle className="size-4" aria-hidden />86</span></div>
                  </div>
                </div>
              </div>
            )}
            {mode === "discuss" && (
              <div className="flex flex-col gap-3">
                {[
                  { score: 412, title: "What finally made dynamic programming click for you?", meta: "Programming · 128 replies" },
                  { score: 97, title: "Best low-shedding breeds for small flats?", meta: "Pet Care and Animals · 41 replies" },
                ].map((t) => (
                  <div key={t.title} className="flex gap-3 rounded-[var(--radius-panel)] bg-[var(--bg-raised)] p-4 ring-1 ring-[var(--line)]">
                    <div className="flex flex-col items-center text-sm font-bold text-signal"><ArrowBigUp className="size-5" aria-hidden />{t.score}</div>
                    <div><p className="font-bold leading-snug">{t.title}</p><p className="mt-1 text-sm text-[var(--fg-muted)]">{t.meta}</p></div>
                  </div>
                ))}
              </div>
            )}
            {mode === "message" && (
              <div className="flex flex-col gap-2 rounded-[var(--radius-panel)] bg-[var(--bg-raised)] p-4 ring-1 ring-[var(--line)]">
                <p className="self-start rounded-2xl rounded-bl-sm bg-[var(--bg-sunk)] px-3 py-2">Loved your trail video — which route was that?</p>
                <p className="self-end rounded-2xl rounded-br-sm bg-signal px-3 py-2 text-white">Triund from McLeod Ganj. Go early!</p>
                <div className="mt-2 flex items-center gap-2 rounded-[var(--radius-chip)] bg-[var(--bg-sunk)] px-3 py-2 text-[var(--fg-muted)]"><span className="flex-1">Message…</span><Send className="size-4" aria-hidden /></div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
