"use client";

import { Clock, Flame, Plus, SearchX } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useApp } from "@/spectra/context/AppProvider";
import { getCategory, isCategoryId, videosByCategory } from "@/spectra/lib/data";
import { cn } from "@/spectra/lib/utils";
import { EmptyState } from "@/spectra/components/ui/EmptyState";
import { CategoryBanner } from "@/spectra/components/video/CategoryBanner";
import { VideoGrid } from "@/spectra/components/video/VideoGrid";

/** "View all" page for a single category. */
export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const { interests, setInterests } = useApp();
  const [sort, setSort] = useState<"popular" | "latest">("popular");

  const valid = isCategoryId(slug);
  const category = getCategory(slug);
  const list = useMemo(() => (valid ? videosByCategory(slug, sort) : []), [valid, slug, sort]);

  if (!valid || !category) {
    return (
      <EmptyState icon={SearchX} title="Category not found" description="This category doesn't exist (yet).">
        <Link href="/explore" className="text-sm font-semibold text-accent-soft hover:underline">
          Browse all categories
        </Link>
      </EmptyState>
    );
  }

  const inFeed = interests.includes(category.id);

  return (
    <div className="space-y-8">
      <CategoryBanner category={category} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
          {(
            [
              { id: "popular", label: "Popular", icon: Flame },
              { id: "latest", label: "Latest", icon: Clock },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSort(id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition",
                sort === id ? "bg-brand text-white" : "text-white/60 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        {!inFeed && (
          <button
            type="button"
            onClick={() => setInterests([...interests, category.id])}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-4 py-2 text-sm font-semibold text-white ring-1 ring-accent/40 transition hover:bg-accent/15"
          >
            <Plus className="h-4 w-4" /> Add to my feed
          </button>
        )}
      </div>

      <VideoGrid key={sort} videos={list} showCategory={false} />
    </div>
  );
}
