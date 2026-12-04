"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "@/spectra/context/AppProvider";
import { getCategory, getCreator } from "@/spectra/lib/data";
import { hasResults, searchAll } from "@/spectra/lib/search";
import { cn, formatCount } from "@/spectra/lib/utils";
import { Avatar } from "@/spectra/components/ui/Avatar";
import { SmartImage } from "@/spectra/components/ui/SmartImage";
import { FollowButton } from "@/spectra/components/creator/FollowButton";

const SUGGESTIONS = ["biryani", "speedrun", "AI tools", "Goa", "workout", "guitar"];

/** Top-bar search with live dropdown results. Enter opens full results on Explore. */
export function SearchBar({ className }: { className?: string }) {
  const router = useRouter();
  const { openVideo } = useApp();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const results = useMemo(() => searchAll(query, 4), [query]);

  // Close on outside click; "/" focuses search
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (wrapper.current && !wrapper.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.key === "/" && target.tagName !== "INPUT" && target.tagName !== "TEXTAREA") {
        e.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const goToResults = (q = query) => {
    if (!q.trim()) return;
    setOpen(false);
    input.current?.blur();
    router.push(`/explore?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div ref={wrapper} className={cn("relative", className)}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          goToResults();
        }}
        className={cn(
          "flex h-11 items-center gap-2.5 rounded-full bg-white/[0.05] px-4 ring-1 ring-white/[0.08] transition-all duration-200",
          open && "bg-white/[0.08] ring-accent/60 shadow-[0_0_0_4px_rgba(155,92,255,0.15)]"
        )}
      >
        <Search className="h-[18px] w-[18px] shrink-0 text-white/45" />
        <input
          ref={input}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          placeholder="Search videos, creators, categories"
          aria-label="Search"
          className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/35 focus:outline-none"
        />
        {query ? (
          <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-white/40 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        ) : (
          <kbd className="hidden rounded-md border border-white/10 px-1.5 text-[10px] text-white/35 lg:inline">/</kbd>
        )}
      </form>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="glass absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[70vh] overflow-y-auto rounded-2xl p-2 shadow-2xl ring-1 ring-white/10 sm:min-w-[420px]"
          >
            {!query.trim() ? (
              <div className="p-3">
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-white/40">Try searching</p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setQuery(s)}
                      className="rounded-full bg-white/[0.06] px-3 py-1.5 text-xs text-white/75 ring-1 ring-white/10 transition hover:bg-accent/20 hover:text-white hover:ring-accent/40"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : !hasResults(results) ? (
              <p className="p-4 text-center text-sm text-white/50">No results for “{query}”</p>
            ) : (
              <>
                {results.categories.length > 0 && (
                  <Group label="Categories">
                    {results.categories.map((c) => {
                      const Icon = c.icon;
                      return (
                        <Link
                          key={c.id}
                          href={`/category/${c.id}`}
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-3 rounded-xl p-2 hover:bg-white/[0.06]"
                        >
                          <span className="grid h-9 w-9 place-items-center rounded-lg" style={{ backgroundImage: `linear-gradient(135deg, ${c.from}, ${c.to})` }}>
                            <Icon className="h-4 w-4 text-white" />
                          </span>
                          <span className="text-sm font-semibold text-white">{c.name}</span>
                          <span className="text-xs text-white/45">{c.tagline}</span>
                        </Link>
                      );
                    })}
                  </Group>
                )}
                {results.creators.length > 0 && (
                  <Group label="Creators">
                    {results.creators.map((c) => (
                      <div key={c.id} className="flex items-center gap-3 rounded-xl p-2 hover:bg-white/[0.06]">
                        <Avatar src={c.avatar} alt={c.name} size={36} verified={c.verified} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">{c.name}</p>
                          <p className="truncate text-xs text-white/45">
                            @{c.username} · {formatCount(c.followers)} followers
                          </p>
                        </div>
                        <FollowButton creatorId={c.id} size="xs" />
                      </div>
                    ))}
                  </Group>
                )}
                {results.videos.length > 0 && (
                  <Group label="Videos">
                    {results.videos.slice(0, 5).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          openVideo(v.id, results.videos.map((x) => x.id));
                        }}
                        className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-white/[0.06]"
                      >
                        <SmartImage
                          src={v.thumbnail.replace("/540/960", "/120/160")}
                          alt=""
                          className="h-12 w-9 shrink-0 rounded-md object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-white">{v.title}</p>
                          <p className="truncate text-xs text-white/45">
                            {getCategory(v.categoryId)?.name} · @{getCreator(v.creatorId)?.username} · {formatCount(v.views)} views
                          </p>
                        </div>
                      </button>
                    ))}
                  </Group>
                )}
                <button
                  type="button"
                  onClick={() => goToResults()}
                  className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl p-2.5 text-sm font-semibold text-accent-soft hover:bg-accent/10"
                >
                  See all results <ArrowRight className="h-4 w-4" />
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <p className="px-2 pb-1 pt-2 text-[11px] font-bold uppercase tracking-wider text-white/40">{label}</p>
      {children}
    </div>
  );
}
