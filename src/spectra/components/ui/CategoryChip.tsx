import type { Category } from "@/spectra/types";
import { cn } from "@/spectra/lib/utils";

/** Small coloured label used on cards and in the player. */
export function CategoryChip({ category, className }: { category: Category; className?: string }) {
  const Icon = category.icon;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur-md",
        className
      )}
      style={{
        backgroundImage: `linear-gradient(120deg, ${category.from}cc, ${category.to}99)`,
        boxShadow: `0 4px 14px -4px ${category.from}`,
      }}
    >
      <Icon className="h-3 w-3" strokeWidth={2.5} />
      {category.name}
    </span>
  );
}
