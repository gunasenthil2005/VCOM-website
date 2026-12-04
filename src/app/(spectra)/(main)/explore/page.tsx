"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, Clock, Flame, Search, SearchX, Sparkles, TrendingUp, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { Category } from "@/spectra/types";
import { categories, categoryStats, creators, thumbnailFor, videos } from "@/spectra/lib/data";
import { hasResults, searchAll } from "@/spectra/lib/search";
import { cn, formatCount } from "@/spectra/lib/utils";
import { EmptyState } from "@/spectra/components/ui/EmptyState";
import { SectionHeader } from "@/spectra/components/ui/SectionHeader";
import { SmartImage } from "@/spectra/components/ui/SmartImage";
import { CreatorCard } from "@/spectra/components/creator/CreatorCard";
import { CategoryRow } from "@/spectra/components/video/CategoryRow";
import { VideoGrid } from "@/spectra/components/video/VideoGrid";

/** Screen 3 — Explore. */
export default function ExplorePage() {
  return (
    <Suspense fallback={null}>
      <Explore />
    </Suspense>
  );
}

function Explore() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const urlQuery = params.get("q") ?? "";
  const [query, setQuery] = useState(urlQuery);

  const lastSynced = useRef(urlQuery);

  // Sync when arriving from the top-bar search (but not from our own URL updates)
  useEffect(() => {
    if (urlQuery !== lastSynced.current) {
      lastSynced.current = urlQuery;
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  // Keep the URL shareable as the user types
  useEffect(() => {
    const t = setTimeout(() => {
      const q = query.trim();
      if (q === lastSynced.current) return;
      lastSynced.current = q;
      router.replace(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname, { scroll: false });
    }, 350);
    return () => clearTimeout(t);
  }, [query, pathname, router]);

  const results = useMemo(() => searchAll(query, 12), [query]);
  const searching = query.trim().length > 0;

  return (
    <div className="space-y-12">
      {/* Hero search */}
      <section className="border-gradient relative overflow-hidden rounded-[28px] bg-ink-850/80 px-5 py-8 sm:px-10 sm:py-12">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-accent/30 blur-[90px]" />
          <div className="absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-electric-blue/20 blur-[90px]" />
          <div className="bg-grid absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        </div>
        <div className="relative max-w-2xl">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-accent-soft">
            <Sparkles className="h-3.5 w-3.5" /> Explore
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Discover your <span className="text-gradient">next obsession</span>
          </h1>
          <div className="mt-6 flex h-14 items-center gap-3 rounded-2xl bg-ink-950/70 px-5 ring-1 ring-white/10 transition focus-within:ring-accent/60 focus-within:shadow-[0_0_0_5px_rgba(155,92,255,0.15)]">
            <Search className="h-5 w-5 text-white/45" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search creators, videos, categories…"
              aria-label="Search Explore"
              className="min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-white/35 focus:outline-none"
            />
            {searching && (
              <button type="button" aria-label="Clear" onClick={() => setQuery("")} className="text-white/45 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
          {!searching && (
            <div className="mt-4 flex flex-wrap gap-2">
              {["street food", "speedrun", "yoga", "startup", "beat"].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setQuery(s)}
                  className="rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white/70 ring-1 ring-white/10 transition hover:bg-accent/20 hover:text-white"
                >
                  #{s.replace(" ", "")}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {searching ? <SearchResultsView query={query} results={results} /> : <DiscoverSections />}
    </div>
  );
}

function SearchResultsView({ query, results }: { query: string; results: ReturnType<typeof searchAll> }) {
  if (!hasResults(results)) {
    return <EmptyState icon={SearchX} title={`No results for “${query}”`} description="Try a different keyword, or browse the categories below." />;
  }
  return (
    <div className="space-y-10">
      {results.categories.length > 0 && (
        <section>
          <SectionHeader title="Categories" />
          <div className="flex flex-wrap gap-3">
            {results.categories.map((c) => (
              <CategoryPill key={c.id} category={c} />
            ))}
          </div>
        </section>
      )}
      {results.creators.length > 0 && (
        <section>
          <SectionHeader title="Creators" subtitle={`${results.creators.length} found`} />
          <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
            {results.creators.map((c) => (
              <CreatorCard key={c.id} creator={c} />
            ))}
          </div>
        </section>
      )}
      {results.videos.length > 0 && (
        <section>
          <SectionHeader title="Videos" subtitle={`${results.videos.length} matching`} />
          <VideoGrid videos={results.videos} />
        </section>
      )}
    </div>
  );
}

function DiscoverSections() {
  const trendingCats = useMemo(() => [...categories].sort((a, b) => b.growth - a.growth).slice(0, 6), []);
  const popular = useMemo(() => [...videos].sort((a, b) => b.views - a.views).slice(0, 8), []);
  const recent = useMemo(() => [...videos].sort((a, b) => a.hoursAgo - b.hoursAgo).slice(0, 12), []);
  const rising = useMemo(() => creators.filter((c) => c.isRising), []);

  return (
    <>
      {/* Trending categories */}
      <section>
        <SectionHeader title="Trending categories" subtitle="Fastest growing this week" icon={TrendingUp} from="#f59e0b" to="#ec4899" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-6">
          {trendingCats.map((c, i) => (
            <TrendingCategoryCard key={c.id} category={c} rank={i + 1} />
          ))}
        </div>
      </section>

      {/* Popular videos */}
      <section>
        <SectionHeader title="Popular right now" subtitle="Most watched across VCOM" icon={Flame} from="#ef4444" to="#f59e0b" />
        <VideoGrid videos={popular} ranked />
      </section>

      {/* Rising creators */}
      <section>
        <SectionHeader title="New & upcoming creators" subtitle="Get in early" icon={Sparkles} from="#9b5cff" to="#ec4899" />
        <div className="scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          {rising.map((c) => (
            <CreatorCard key={c.id} creator={c} />
          ))}
        </div>
      </section>

      {/* Recently uploaded */}
      <CategoryRow title="Recently uploaded" subtitle="Fresh from creators you'll love" videos={recent} showCategory />

      {/* Category discovery bento */}
      <section>
        <SectionHeader title="Discover by category" subtitle="Every world, one tap away" icon={Clock} from="#3b82f6" to="#9b5cff" />
        <div className="grid grid-flow-dense auto-rows-[140px] grid-cols-2 gap-3 sm:auto-rows-[170px] sm:grid-cols-4 sm:gap-4 lg:grid-cols-6">
          {categories.map((c, i) => (
            <DiscoveryTile key={c.id} category={c} large={i === 0 || i === 7} index={i} />
          ))}
        </div>
      </section>
    </>
  );
}

function TrendingCategoryCard({ category, rank }: { category: Category; rank: number }) {
  const Icon = category.icon;
  const stats = categoryStats(category.id);
  return (
    <Link href={`/category/${category.id}`} className="group">
      <motion.div
        whileHover={{ y: -4 }}
        className="relative h-full overflow-hidden rounded-2xl bg-ink-850 p-4 ring-1 ring-white/[0.07] transition-shadow group-hover:shadow-[0_0_0_1px_rgba(155,92,255,0.5),0_16px_40px_-14px_rgba(155,92,255,0.6)]"
      >
        <div className="absolute inset-0 opacity-40 transition-opacity group-hover:opacity-70" style={{ backgroundImage: `radial-gradient(100% 80% at 100% 0%, ${category.from}, transparent 70%)` }} />
        <div className="relative flex items-start justify-between">
          <span className="grid h-10 w-10 place-items-center rounded-xl" style={{ backgroundImage: `linear-gradient(135deg, ${category.from}, ${category.to})` }}>
            <Icon className="h-5 w-5 text-white" />
          </span>
          <span className="font-display text-2xl font-extrabold text-white/15">#{rank}</span>
        </div>
        <p className="relative mt-4 font-display font-semibold text-white">{category.name}</p>
        <div className="relative mt-1 flex items-center justify-between text-xs">
          <span className="text-white/50">{formatCount(stats.totalViews)} views</span>
          <span className="inline-flex items-center gap-0.5 font-bold text-emerald-400">
            <ArrowUpRight className="h-3.5 w-3.5" />
            {category.growth}%
          </span>
        </div>
      </motion.div>
    </Link>
  );
}

function DiscoveryTile({ category, large, index }: { category: Category; large: boolean; index: number }) {
  const Icon = category.icon;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ delay: Math.min(index * 0.03, 0.3) }}
      className={cn(large && "col-span-2 row-span-2")}
    >
      <Link href={`/category/${category.id}`} className="group relative block h-full overflow-hidden rounded-2xl ring-1 ring-white/[0.07]">
        <SmartImage
          src={thumbnailFor(`tile-${category.id}`, large ? 800 : 400, large ? 800 : 400)}
          alt=""
          fallbackFrom={category.from}
          fallbackTo={category.to}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 opacity-80 mix-blend-multiply" style={{ backgroundImage: `linear-gradient(135deg, ${category.from}, ${category.to})` }} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-between p-4">
          <Icon className={cn("text-white drop-shadow-lg", large ? "h-10 w-10" : "h-6 w-6")} strokeWidth={1.8} />
          <div>
            <p className={cn("font-display font-bold text-white", large ? "text-2xl sm:text-3xl" : "text-base")}>{category.name}</p>
            {large && <p className="text-sm text-white/75">{category.tagline}</p>}
          </div>
        </div>
        <ArrowUpRight className="absolute right-3 top-3 h-5 w-5 translate-y-1 text-white opacity-0 transition-all group-hover:translate-y-0 group-hover:opacity-100" />
      </Link>
    </motion.div>
  );
}

function CategoryPill({ category }: { category: Category }) {
  const Icon = category.icon;
  return (
    <Link
      href={`/category/${category.id}`}
      className="inline-flex items-center gap-2.5 rounded-full bg-white/[0.05] py-1.5 pl-1.5 pr-4 text-sm font-semibold text-white ring-1 ring-white/10 transition hover:ring-accent/50"
    >
      <span className="grid h-8 w-8 place-items-center rounded-full" style={{ backgroundImage: `linear-gradient(135deg, ${category.from}, ${category.to})` }}>
        <Icon className="h-4 w-4" />
      </span>
      {category.name}
    </Link>
  );
}
