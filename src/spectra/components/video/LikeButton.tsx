"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Heart } from "lucide-react";
import { useApp } from "@/spectra/context/AppProvider";
import { cn, formatCount } from "@/spectra/lib/utils";

interface LikeButtonProps {
  videoId: string;
  baseLikes: number;
  /** "inline" = icon + count in a row; "stack" = big icon with count underneath (player) */
  layout?: "inline" | "stack";
  className?: string;
}

export function LikeButton({ videoId, baseLikes, layout = "inline", className }: LikeButtonProps) {
  const { isLiked, toggleLike } = useApp();
  const liked = isLiked(videoId);
  const count = baseLikes + (liked ? 1 : 0);

  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={liked ? "Unlike" : "Like"}
      onClick={(e) => {
        e.stopPropagation();
        toggleLike(videoId);
      }}
      className={cn(
        "group/like relative inline-flex items-center font-semibold transition-colors",
        layout === "inline" ? "gap-1 text-xs" : "flex-col gap-1 text-[11px]",
        liked ? "text-hot-pink" : "text-white/70 hover:text-white",
        className
      )}
    >
      <span
        className={cn(
          "relative grid place-items-center",
          layout === "stack" && "h-12 w-12 rounded-full bg-white/10 backdrop-blur-md ring-1 ring-white/10 group-hover/like:bg-white/15"
        )}
      >
        <motion.span
          key={liked ? "on" : "off"}
          initial={{ scale: liked ? 0.4 : 1 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 14 }}
          className="grid place-items-center"
        >
          <Heart className={cn(layout === "stack" ? "h-6 w-6" : "h-3.5 w-3.5", liked && "fill-current")} />
        </motion.span>
        <AnimatePresence>
          {liked && (
            <motion.span
              initial={{ scale: 0.3, opacity: 0.8 }}
              animate={{ scale: 2.2, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
              className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-hot-pink"
            />
          )}
        </AnimatePresence>
      </span>
      <span className="tabular-nums">{formatCount(count)}</span>
    </button>
  );
}
