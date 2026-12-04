import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Category } from "@/spectra/types";
import { categoryStats } from "@/spectra/lib/data";
import { formatCount } from "@/spectra/lib/utils";
import { Avatar } from "@/spectra/components/ui/Avatar";

interface CategoryBannerProps {
  category: Category;
  /** Link to the full category page */
  showViewAll?: boolean;
}

export function CategoryBanner({ category, showViewAll = false }: CategoryBannerProps) {
  const Icon = category.icon;
  const stats = categoryStats(category.id);

  return (
    <div
      className="relative overflow-hidden rounded-3xl p-6 sm:p-8"
      style={{ backgroundImage: `linear-gradient(125deg, ${category.from}55, ${category.to}22 55%, transparent)` }}
    >
      <div className="bg-grid absolute inset-0 opacity-60 [mask-image:linear-gradient(to_right,black,transparent)]" />
      <Icon
        aria-hidden
        className="absolute -right-6 -top-6 h-48 w-48 rotate-12 opacity-[0.12] sm:h-64 sm:w-64"
        strokeWidth={1.2}
        style={{ color: category.from }}
      />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <span
            className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl"
            style={{ backgroundImage: `linear-gradient(135deg, ${category.from}, ${category.to})`, boxShadow: `0 12px 36px -10px ${category.from}` }}
          >
            <Icon className="h-8 w-8 text-white" strokeWidth={2} />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">{category.name}</h1>
            <p className="text-sm text-white/65">{category.tagline}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <Stat label="Videos" value={`${stats.videoCount}`} />
          <Stat label="Views" value={formatCount(stats.totalViews)} />
          <div className="flex -space-x-2">
            {stats.creators.map((c) => (
              <Avatar key={c.id} src={c.avatar} alt={c.name} size={32} className="ring-2 ring-ink-900 rounded-full" />
            ))}
          </div>
          {showViewAll && (
            <Link
              href={`/category/${category.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/15"
            >
              Open page <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-display text-xl font-bold tabular-nums text-white">{value}</p>
      <p className="text-[11px] uppercase tracking-wider text-white/50">{label}</p>
    </div>
  );
}
