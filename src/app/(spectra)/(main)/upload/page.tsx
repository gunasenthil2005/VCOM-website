"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, CloudUpload, Film, X } from "lucide-react";
import { useRef, useState } from "react";
import type { CategoryId } from "@/spectra/types";
import { categories } from "@/spectra/lib/data";
import { cn } from "@/spectra/lib/utils";
import { Button } from "@/spectra/components/ui/Button";

/** Upload screen (UI only — no backend yet). */
export default function UploadPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [done, setDone] = useState(false);

  const pick = (f: File | undefined) => {
    if (!f || !f.type.startsWith("video/")) return;
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setTitle(f.name.replace(/\.[^.]+$/, ""));
  };

  const reset = () => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    setTitle("");
    setCategory(null);
    setDone(false);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Upload a video</h1>
      <p className="mt-1 text-sm text-white/50">Pick a category so the right audience finds it.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Drop zone / preview */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files[0]);
          }}
          className={cn(
            "relative aspect-[9/16] overflow-hidden rounded-3xl border-2 border-dashed transition-colors",
            dragging ? "border-accent bg-accent/10" : "border-white/15 bg-ink-850/70",
            preview && "border-solid border-transparent glow-ring"
          )}
        >
          {preview ? (
            <>
              <video src={preview} className="h-full w-full object-cover" autoPlay muted loop playsInline />
              <button type="button" onClick={reset} aria-label="Remove video" className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white">
                <X className="h-4 w-4" />
              </button>
            </>
          ) : (
            <button type="button" onClick={() => inputRef.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-4 p-6 text-center">
              <motion.span animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 2.4 }} className="grid h-16 w-16 place-items-center rounded-2xl bg-brand shadow-[0_12px_40px_-8px_rgba(155,92,255,0.8)]">
                <CloudUpload className="h-8 w-8 text-white" />
              </motion.span>
              <span className="font-display text-lg font-semibold text-white">Drag & drop a video</span>
              <span className="text-xs text-white/45">or click to browse · MP4, MOV · up to 90s, vertical works best</span>
            </button>
          )}
          <input ref={inputRef} type="file" accept="video/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>

        {/* Details */}
        <div className="space-y-6 rounded-3xl bg-ink-850/70 p-5 ring-1 ring-white/[0.06] sm:p-7">
          <div>
            <label htmlFor="title" className="text-sm font-semibold text-white">Title</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              placeholder="Give your video a catchy title"
              className="mt-2 h-12 w-full rounded-xl bg-ink-950/70 px-4 text-sm text-white ring-1 ring-white/10 placeholder:text-white/30 focus:outline-none focus:ring-accent/60"
            />
            <p className="mt-1 text-right text-xs text-white/35">{title.length}/80</p>
          </div>

          <div>
            <p className="text-sm font-semibold text-white">Category</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {categories.map((c) => {
                const Icon = c.icon;
                const active = category === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition",
                      active ? "text-white glow-ring" : "bg-white/[0.05] text-white/65 ring-1 ring-white/10 hover:text-white"
                    )}
                    style={active ? { backgroundImage: `linear-gradient(135deg, ${c.from}, ${c.to})` } : undefined}
                  >
                    <Icon className="h-3.5 w-3.5" /> {c.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-white/[0.06] pt-5">
            <p className="flex items-center gap-2 text-xs text-white/45">
              <Film className="h-4 w-4" /> {file ? file.name : "No file selected"}
            </p>
            <Button size="lg" disabled={!file || !category || !title.trim()} onClick={() => setDone(true)}>
              Publish
            </Button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {done && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] grid place-items-center bg-black/70 p-6 backdrop-blur-md" onClick={reset}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="border-gradient max-w-sm rounded-3xl bg-ink-850 p-8 text-center" onClick={(e) => e.stopPropagation()}>
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
              <h2 className="mt-4 font-display text-xl font-bold text-white">Ready to publish!</h2>
              <p className="mt-2 text-sm text-white/55">This is a demo — uploads will go live once the backend is connected.</p>
              <Button className="mt-6 w-full" onClick={reset}>Upload another</Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
